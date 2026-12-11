import { ApiError, apiClient } from '@/shared/lib/api-client';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import type {
  JoinCatalog,
  JoinErrorCode,
  JoinFieldErrors,
  JoinQuote,
  JoinRequest,
  JoinStarted,
  JoinStatus,
  StartResult,
} from '../types';

// Joining a gym from its website (server only). Every call is scoped to the gym whose website
// the request came to: `subdomain` is resolved from the request host (see ../actions.ts), never
// taken from the browser.
//
// TODO(api): the backend (gym_services) has none of this yet: no membership plans, branch prices,
// public member registration, member codes, payments or Chapa. The flow expects:
//
//   GET  /public/sites/{subdomain}/join/catalog
//        -> JoinCatalog: active plans for sale online and active branches of that gym only
//   POST /public/sites/{subdomain}/join/quotes          { planId, branchId|null }
//        -> 201 JoinQuote (backend price and total; checks plan, branch and coverage)
//        -> 422 { code: 'PLAN_UNAVAILABLE' | 'BRANCH_UNAVAILABLE' }
//   POST /public/sites/{subdomain}/join                 JoinRequest, header Idempotency-Key
//        Creates the member account (or refuses a duplicate), the member's relationship with
//        this gym, a pending membership and payment, and starts a Chapa checkout whose
//        return_url is https://{subdomain}.{root}/?join=payment&ref={reference}.
//        -> 201 JoinStarted { reference, checkoutUrl }
//        -> 409 { code: 'ACCOUNT_EXISTS_EMAIL' | 'ACCOUNT_EXISTS_PHONE' | 'ALREADY_MEMBER' }
//        -> 422 { code: 'PLAN_UNAVAILABLE' | 'BRANCH_UNAVAILABLE' | 'QUOTE_EXPIRED' }
//        -> 400 { code: 'VALIDATION', fieldErrors: { [field]: errorKey } }
//        -> 502 { code: 'PAYMENT_UNAVAILABLE' } (Chapa could not be reached)
//   GET  /public/sites/{subdomain}/join/{reference}
//        -> JoinStatus, verified with Chapa by the backend (never from the redirect alone);
//           `confirmation` only once the membership is active. `reference` must be an
//           unguessable, short-lived token because the response includes the member's name and
//           member code.
//   POST /public/sites/{subdomain}/join/{reference}/payments   header Idempotency-Key
//        -> 201 { checkoutUrl } a new checkout for the same pending membership (failed or
//           cancelled payment); 409 when the membership is already active.
//
// Still missing beyond these: signing in to join with an existing account, a Member Portal to
// continue in, and a member-facing QR credential (attendance uses rotating kiosk QR codes).

const base = (subdomain: string) => `/public/sites/${encodeURIComponent(subdomain)}/join`;
const mock = () => import('./mock/mock-join');

export async function getJoinCatalog(subdomain: string): Promise<JoinCatalog> {
  if (isMockDataEnabled()) return (await mock()).mockCatalog(subdomain);
  return apiClient.get<JoinCatalog>(`${base(subdomain)}/catalog`, { cache: 'no-store' });
}

export type QuoteResult =
  | { ok: true; quote: JoinQuote }
  | { ok: false; code: 'PLAN_UNAVAILABLE' | 'BRANCH_UNAVAILABLE' | 'UNKNOWN' };

export async function quoteJoin(
  subdomain: string,
  planId: string,
  branchId: string | null
): Promise<QuoteResult> {
  try {
    const quote = isMockDataEnabled()
      ? await (await mock()).mockQuote(subdomain, planId, branchId)
      : await apiClient.post<JoinQuote>(`${base(subdomain)}/quotes`, { planId, branchId });
    return { ok: true, quote };
  } catch (error) {
    const code = errorCode(error);
    return {
      ok: false,
      code: code === 'PLAN_UNAVAILABLE' || code === 'BRANCH_UNAVAILABLE' ? code : 'UNKNOWN',
    };
  }
}

/** Never logs the request: it contains the member's password. */
export async function startJoin(
  subdomain: string,
  request: JoinRequest,
  idempotencyKey: string
): Promise<StartResult> {
  try {
    const started = isMockDataEnabled()
      ? await (await mock()).mockStartJoin(subdomain, request, idempotencyKey)
      : await apiClient.post<JoinStarted>(base(subdomain), request, {
          'Idempotency-Key': idempotencyKey,
        });
    return { ok: true, started };
  } catch (error) {
    if (!(error instanceof ApiError)) return { ok: false, code: 'NETWORK' };
    const code = errorCode(error);
    const fieldErrors = fieldErrorsOf(error);
    return { ok: false, code, ...(fieldErrors ? { fieldErrors } : {}) };
  }
}

/** Null when the reference is unknown to this gym. */
export async function getJoinStatus(
  subdomain: string,
  reference: string
): Promise<JoinStatus | null> {
  try {
    return isMockDataEnabled()
      ? await (await mock()).mockStatus(subdomain, reference)
      : await apiClient.get<JoinStatus>(`${base(subdomain)}/${encodeURIComponent(reference)}`, {
          cache: 'no-store',
        });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function retryJoinPayment(
  subdomain: string,
  reference: string,
  idempotencyKey: string
): Promise<{ checkoutUrl: string }> {
  if (isMockDataEnabled()) return (await mock()).mockRetry(subdomain, reference);
  return apiClient.post<{ checkoutUrl: string }>(
    `${base(subdomain)}/${encodeURIComponent(reference)}/payments`,
    {},
    { 'Idempotency-Key': idempotencyKey }
  );
}

const KNOWN: JoinErrorCode[] = [
  'ACCOUNT_EXISTS_EMAIL',
  'ACCOUNT_EXISTS_PHONE',
  'ALREADY_MEMBER',
  'PLAN_UNAVAILABLE',
  'BRANCH_UNAVAILABLE',
  'QUOTE_EXPIRED',
  'PAYMENT_UNAVAILABLE',
  'VALIDATION',
];

function errorCode(error: unknown): JoinErrorCode {
  if (!(error instanceof ApiError)) return 'NETWORK';
  const code = (error.body as { code?: unknown } | null)?.code;
  return typeof code === 'string' && (KNOWN as string[]).includes(code)
    ? (code as JoinErrorCode)
    : 'UNKNOWN';
}

function fieldErrorsOf(error: ApiError): JoinFieldErrors | undefined {
  const fields = (error.body as { fieldErrors?: unknown } | null)?.fieldErrors;
  if (!fields || typeof fields !== 'object') return undefined;
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => typeof value === 'string')
  ) as JoinFieldErrors;
}
