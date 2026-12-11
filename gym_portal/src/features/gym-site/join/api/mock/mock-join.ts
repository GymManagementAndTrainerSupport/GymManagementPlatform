// ⚠️ DEVELOPMENT SAMPLE DATA — no real payments, members or member codes. Loaded only when mock
// data is enabled (see shared/lib/mock-data.ts), and only through api/join-api.ts, until the
// backend exposes joining a gym (see the contract there). Plans and branches come from the sample
// gym websites so prices match the membership pages. Checkout goes to a sample payment page on the
// gym's website (/join-checkout), not to Chapa; nothing is charged. Delete this folder, the
// join-checkout route and its proxy rule once the API is wired.
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { ApiError } from '@/shared/lib/api-client';
import { mockGetGymSite } from '../../../api/mock/mock-gym-sites';
import { siteOrigin } from '../../../lib/host';
import type { GymSite } from '../../../types';
import type {
  JoinCatalog,
  JoinConfirmation,
  JoinPlan,
  JoinQuote,
  JoinRequest,
  JoinStarted,
  JoinStatus,
} from '../../types';

export type MockOutcome = 'paid' | 'failed' | 'cancelled';

type MockJoin = {
  subdomain: string;
  reference: string;
  request: Omit<JoinRequest, 'member'> & { fullName: string };
  quote: JoinQuote;
  state: 'pending' | 'active' | 'failed' | 'cancelled';
  /** When a paid sample checkout counts as verified (simulates the backend checking Chapa). */
  verifiedAt: number | null;
  confirmation: JoinConfirmation | null;
};

type Store = {
  quotes: Map<string, JoinQuote & { subdomain: string }>;
  joins: Map<string, MockJoin>;
  idempotency: Map<string, JoinStarted>;
  memberCodes: Set<string>;
};

// Kept on globalThis so the actions, the sample checkout page and hot reloads share one store.
const store: Store = ((globalThis as { __mockJoinStore?: Store }).__mockJoinStore ??= {
  quotes: new Map(),
  joins: new Map(),
  idempotency: new Map(),
  memberCodes: new Set(),
});

/** Sample accounts that already exist, to try the duplicate-account handling. */
const TAKEN_EMAIL = 'taken@member.example';
const TAKEN_PHONE = '0911000001';
const ACTIVE_MEMBER_EMAIL = 'member@member.example';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
function fail(status: number, code: string): never {
  throw new ApiError(status, '/public/sites/…/join', { code });
}

async function site(subdomain: string): Promise<GymSite> {
  const found = await mockGetGymSite(subdomain);
  if (!found) fail(404, 'NOT_FOUND');
  return found;
}

/** Sample gym code: initials of the gym name ("Sample Gym A" → SGA). The backend owns real ones. */
const gymCode = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 3)
    .padEnd(3, 'X');

function toCatalog(gym: GymSite): JoinCatalog {
  const allIds = gym.branches.map((b) => b.id);
  const plans: JoinPlan[] = gym.plans.map((plan) => {
    const all = plan.validAtAllBranches;
    return {
      id: plan.id,
      name: plan.name,
      description: plan.description,
      period: plan.period,
      currency: plan.currency,
      coverage: all ? 'all_branches' : 'single_branch',
      branchIds: all ? allIds : plan.branchIds.filter((id) => allIds.includes(id)),
      requiresBranch: !all,
      pricing: { kind: 'single', price: plan.price },
      benefits: plan.benefits,
    };
  });
  // One sample plan with a different price per branch, to exercise branch pricing (FR-MEM-02).
  if (gym.branches.length > 1) {
    plans.push({
      id: `sample-flex-${gym.gym.slug}`,
      name: 'Sample single-branch plan',
      description: 'Sample plan: valid at one branch, priced per branch.',
      period: 'month',
      currency: 'ETB',
      coverage: 'single_branch',
      branchIds: allIds,
      requiresBranch: true,
      pricing: {
        kind: 'per_branch',
        prices: gym.branches.map((b, i) => ({ branchId: b.id, price: 1200 + i * 300 })),
      },
      benefits: [],
    });
  }
  return {
    plans: plans.filter((plan) => plan.branchIds.length > 0),
    branches: gym.branches.map((b) => ({ id: b.id, name: b.name, city: b.city, area: b.area })),
  };
}

export async function mockCatalog(subdomain: string): Promise<JoinCatalog> {
  await wait(400);
  return toCatalog(await site(subdomain));
}

export async function mockQuote(
  subdomain: string,
  planId: string,
  branchId: string | null
): Promise<JoinQuote> {
  await wait(300);
  const catalog = toCatalog(await site(subdomain));
  const plan = catalog.plans.find((p) => p.id === planId);
  if (!plan) fail(422, 'PLAN_UNAVAILABLE');
  if (plan.requiresBranch && (!branchId || !plan.branchIds.includes(branchId)))
    fail(422, 'BRANCH_UNAVAILABLE');
  if (!plan.requiresBranch && branchId) fail(422, 'BRANCH_UNAVAILABLE');
  const price =
    plan.pricing.kind === 'single'
      ? plan.pricing.price
      : plan.pricing.prices.find((p) => p.branchId === branchId)!.price;
  const quote: JoinQuote = {
    quoteId: randomUUID(),
    planId,
    branchId,
    currency: plan.currency,
    lines: [{ label: 'Membership', amount: price }],
    total: price,
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  };
  store.quotes.set(quote.quoteId, { ...quote, subdomain });
  return quote;
}

export async function mockStartJoin(
  subdomain: string,
  request: JoinRequest,
  idempotencyKey: string
): Promise<JoinStarted> {
  await wait(700);
  const repeated = store.idempotency.get(`${subdomain}:${idempotencyKey}`);
  if (repeated) return repeated;

  const quote = store.quotes.get(request.quoteId);
  if (
    !quote ||
    quote.subdomain !== subdomain ||
    quote.planId !== request.planId ||
    quote.branchId !== request.branchId ||
    Date.parse(quote.expiresAt) < Date.now()
  )
    fail(422, 'QUOTE_EXPIRED');
  const email = request.member.email.toLowerCase();
  if (email === TAKEN_EMAIL) fail(409, 'ACCOUNT_EXISTS_EMAIL');
  if (request.member.phone === TAKEN_PHONE) fail(409, 'ACCOUNT_EXISTS_PHONE');
  if (email === ACTIVE_MEMBER_EMAIL) fail(409, 'ALREADY_MEMBER');

  const reference = randomBytes(16).toString('hex');
  store.joins.set(reference, {
    subdomain,
    reference,
    request: {
      quoteId: request.quoteId,
      planId: request.planId,
      branchId: request.branchId,
      fullName: request.member.fullName,
    },
    quote,
    state: 'pending',
    verifiedAt: null,
    confirmation: null,
  });
  const started = { reference, checkoutUrl: checkoutUrl(subdomain, reference) };
  store.idempotency.set(`${subdomain}:${idempotencyKey}`, started);
  return started;
}

const checkoutUrl = (subdomain: string, reference: string) =>
  `${siteOrigin(subdomain)}/join-checkout?ref=${reference}`;

const addPeriod = (start: Date, period: JoinPlan['period']) => {
  const end = new Date(start);
  if (period === 'day') end.setDate(end.getDate() + 1);
  else if (period === 'week') end.setDate(end.getDate() + 7);
  else if (period === 'month') end.setMonth(end.getMonth() + 1);
  else if (period === 'quarter') end.setMonth(end.getMonth() + 3);
  else end.setFullYear(end.getFullYear() + 1);
  return end;
};

async function activate(join: MockJoin): Promise<void> {
  const gym = await site(join.subdomain);
  const catalog = toCatalog(gym);
  const plan = catalog.plans.find((p) => p.id === join.request.planId)!;
  const code = gymCode(gym.gym.name);
  let memberCode: string;
  do memberCode = `${code}-${String(randomInt(0, 10_000)).padStart(4, '0')}`;
  while (store.memberCodes.has(memberCode));
  store.memberCodes.add(memberCode);
  const start = new Date();
  join.state = 'active';
  join.confirmation = {
    member: { fullName: join.request.fullName, memberCode },
    membership: {
      planName: plan.name,
      period: plan.period,
      coverage: plan.coverage,
      branch: catalog.branches.find((b) => b.id === join.request.branchId) ?? null,
      startDate: start.toISOString().slice(0, 10),
      endDate: addPeriod(start, plan.period).toISOString().slice(0, 10),
    },
    payment: {
      amount: join.quote.total,
      currency: join.quote.currency,
      paidAt: new Date().toISOString(),
      receiptNumber: `SAMPLE-${join.reference.slice(0, 8).toUpperCase()}`,
      receiptUrl: null,
    },
  };
}

export async function mockStatus(subdomain: string, reference: string): Promise<JoinStatus> {
  await wait(300);
  const join = store.joins.get(reference);
  if (!join || join.subdomain !== subdomain) fail(404, 'NOT_FOUND');
  // A paid sample checkout is "verified" a few seconds after the visitor returns.
  if (join.state === 'pending' && join.verifiedAt && Date.now() >= join.verifiedAt)
    await activate(join);
  return {
    reference,
    state: join.state,
    canRetry: join.state === 'failed' || join.state === 'cancelled',
    confirmation: join.confirmation,
  };
}

export async function mockRetry(
  subdomain: string,
  reference: string
): Promise<{ checkoutUrl: string }> {
  await wait(400);
  const join = store.joins.get(reference);
  if (!join || join.subdomain !== subdomain) fail(404, 'NOT_FOUND');
  if (join.state === 'active') fail(409, 'ALREADY_ACTIVE');
  join.state = 'pending';
  join.verifiedAt = null;
  return { checkoutUrl: checkoutUrl(subdomain, reference) };
}

/** The sample checkout page: what it shows about the pending payment. */
export async function mockCheckoutDetails(subdomain: string, reference: string) {
  const join = store.joins.get(reference);
  if (!join || join.subdomain !== subdomain || join.state === 'active') return null;
  const gym = await site(subdomain);
  return { gymName: gym.gym.name, total: join.quote.total, currency: join.quote.currency };
}

/** The sample checkout page's buttons. Paid checkouts are verified a few seconds later. */
export async function mockCompleteCheckout(
  subdomain: string,
  reference: string,
  outcome: MockOutcome
): Promise<void> {
  const join = store.joins.get(reference);
  if (!join || join.subdomain !== subdomain || join.state === 'active') return;
  if (outcome === 'paid') {
    join.state = 'pending';
    join.verifiedAt = Date.now() + 4000;
  } else {
    join.state = outcome;
  }
}
