import { randomInt } from 'node:crypto';
import {
  createMockDeskMembersDataset,
  updateMockDeskMemberMembership,
} from '@/features/desk/members/mocks/desk-members.mock';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { computeSaleCoverageDates, validateSaleInitiation } from '../lib/sales-rules';
import { getOrSeedGymSalesStore } from '../mocks/desk-sales.mock';
import type {
  CollectDeskPaymentOutcome,
  CollectDeskPaymentResult,
  DeskSalesPageData,
  DeskSalesPaymentMethod,
  DeskSalesReceipt,
  DeskSalesTransactionRecord,
  InitiateDeskSaleInput,
  InitiateDeskSaleResult,
} from '../types/desk-sales.types';

// Receptionist Sales, Renewal, Payment Collection, and Receipt data-access service.
//
// TODO(api): gym_services does not yet expose front-desk sales/payment endpoints.
// When Modules 4 & 5 ship, replace the `isMockDataEnabled()` branches below with authenticated
// `apiClient` calls scoped to the active gym (FR-MEM-07..17, FR-PAY-01..06):
//   GET  /sales/transactions
//   POST /memberships/sell          (with Idempotency-Key -> returns PENDING membership & tx)
//   POST /memberships/:id/renew     (with Idempotency-Key -> returns PENDING renewal & tx)
//   POST /payments/cash             (with Idempotency-Key -> marks PAID & issues receipt)
//   POST /payments/chapa/initiate   &  GET /payments/:reference/status

export class DeskSalesUnavailableError extends Error {
  constructor(message = 'Sales service is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskSalesUnavailableError';
  }
}

function gymCodePrefix(gymName: string): string {
  const initials = gymName
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
  return initials.padEnd(3, 'X');
}

function daysBetweenDates(fromDate: Date, toIsoDate: string): number {
  const startUtc = Date.UTC(
    fromDate.getUTCFullYear(),
    fromDate.getUTCMonth(),
    fromDate.getUTCDate()
  );
  const [y, m, d] = toIsoDate.split('-').map(Number);
  const endUtc = Date.UTC(y, m - 1, d);
  return Math.round((endUtc - startUtc) / 86_400_000);
}

export async function getDeskSalesData(context: {
  gymId?: string;
  gymName?: string;
  receptionistName?: string;
  referenceDate?: Date;
}): Promise<DeskSalesPageData> {
  if (!isMockDataEnabled()) {
    throw new DeskSalesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const gymName = context.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A');
  const receptionistName = context.receptionistName ?? 'Hana Receptionist';

  const dataset = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  });
  const store = getOrSeedGymSalesStore({
    gymId: dataset.gym.id,
    gymName: dataset.gym.name,
    receptionistName,
    referenceDate: now,
  });

  const members = dataset.members.filter((m) => m.gymId === dataset.gym.id);
  const transactions = [...store.transactions].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );

  return {
    gym: dataset.gym,
    receptionistName,
    members,
    branchOptions: dataset.branchOptions.filter((b) => b.isActive),
    planOptions: dataset.planOptions,
    trainerOptions: dataset.trainerOptions,
    transactions,
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}

/**
 * Step 1 of Sale / Renewal (SRS FR-MEM-07):
 * Initiates the transaction in PENDING status and stores the membership snapshot without activating it yet.
 */
export async function initiateDeskSale(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: InitiateDeskSaleInput
): Promise<InitiateDeskSaleResult> {
  if (!isMockDataEnabled()) {
    throw new DeskSalesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const data = await getDeskSalesData({ ...context, referenceDate: now });
  const store = getOrSeedGymSalesStore({
    gymId: data.gym.id,
    gymName: data.gym.name,
    receptionistName: data.receptionistName,
    referenceDate: now,
  });

  const idemKey = input.idempotencyKey?.trim();
  if (idemKey) {
    const existingTxId = store.idempotency.get(`init:${idemKey}`);
    const existingTx = existingTxId
      ? store.transactions.find((item) => item.id === existingTxId)
      : undefined;
    const member = existingTx
      ? data.members.find((item) => item.id === existingTx.memberId)
      : undefined;
    if (existingTx && member) {
      return {
        ok: true,
        transaction: existingTx,
        updatedMember: member,
        source: 'mock',
      };
    }
  }

  const member = data.members.find((item) => item.id === input.memberId) ?? null;
  const error = validateSaleInitiation({
    input,
    member,
    branchOptions: data.branchOptions,
    planOptions: data.planOptions,
    referenceDate: now,
  });
  if (error || !member) {
    return {
      ok: false,
      message: error ?? 'Invalid transaction details.',
    };
  }

  const branch = data.branchOptions.find((item) => item.id === input.branchId)!;
  const plan = data.planOptions.find((item) => item.id === input.planId)!;
  const { startDate, endDate } = computeSaleCoverageDates({
    member,
    transactionType: input.transactionType,
    period: plan.period,
    requestedStartDate: input.startDate,
    referenceDate: now,
  });

  const prefix = gymCodePrefix(data.gym.name);
  store.receiptCounter += 1;
  const reference =
    input.paymentMethod === 'CHAPA'
      ? `SIM-CHAPA-${randomInt(100000, 999999)}`
      : `${prefix}-TX-${store.receiptCounter}`;

  const tx: DeskSalesTransactionRecord = {
    id: `tx-${Date.now()}-${randomInt(100, 999)}`,
    gymId: data.gym.id,
    memberId: member.id,
    memberName: member.fullName,
    memberCode: member.memberCode,
    memberPhone: member.phone,
    transactionType: input.transactionType,
    branchId: branch.id,
    branchName: branch.name,
    planId: plan.id,
    planName: plan.name,
    period: plan.period,
    coverageStartDate: startDate,
    coverageEndDate: endDate,
    amount: plan.price,
    currency: plan.currency,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'PENDING',
    reference,
    receipt: null,
    failureReason: null,
    createdAt: now.toISOString(),
    paidAt: null,
  };

  store.transactions.unshift(tx);
  if (idemKey) {
    store.idempotency.set(`init:${idemKey}`, tx.id);
  }

  let updatedMember = member;
  if (input.transactionType === 'NEW_SALE') {
    const patch = {
      branchName: branch.name,
      membershipPlanName: plan.name,
      membershipStatus: 'PENDING' as const,
      membershipStartsAt: `${startDate}T08:00:00.000Z`,
      membershipExpiresAt: `${endDate}T23:59:59.000Z`,
      daysUntilExpiry: null,
    };
    updateMockDeskMemberMembership(data.gym.id, member.id, patch);
    updatedMember = { ...member, ...patch };
  }

  return {
    ok: true,
    transaction: tx,
    updatedMember,
    source: 'mock',
  };
}

/**
 * Step 2 of Sale / Renewal (SRS FR-PAY-01..06, FR-MEM-07):
 * Records Cash or simulates Chapa confirmation. Activates membership & issues receipt ONLY when PAID.
 */
export async function collectDeskPayment(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: {
    transactionId: string;
    paymentMethod: DeskSalesPaymentMethod;
    outcome: CollectDeskPaymentOutcome;
    idempotencyKey?: string;
    receptionistPassword?: string;
    verifyReceptionistPassword?: (password: string) => Promise<boolean>;
  }
): Promise<CollectDeskPaymentResult> {
  if (!isMockDataEnabled()) {
    throw new DeskSalesUnavailableError();
  }

  const now = context.referenceDate ?? new Date();
  const data = await getDeskSalesData({ ...context, referenceDate: now });
  const store = getOrSeedGymSalesStore({
    gymId: data.gym.id,
    gymName: data.gym.name,
    receptionistName: data.receptionistName,
    referenceDate: now,
  });

  const idemKey = input.idempotencyKey?.trim();
  if (idemKey && store.idempotency.has(`pay:${idemKey}`)) {
    const cachedTxId = store.idempotency.get(`pay:${idemKey}`)!;
    const cachedTx = store.transactions.find((item) => item.id === cachedTxId);
    if (cachedTx) {
      return {
        ok: true,
        transaction: cachedTx,
        updatedMember: data.members.find((m) => m.id === cachedTx.memberId) ?? null,
        message: 'Duplicate payment request ignored (Idempotency-Key FR-PAY-01).',
        source: 'mock',
      };
    }
  }

  const tx = store.transactions.find(
    (item) => item.id === input.transactionId && item.gymId === data.gym.id
  );
  if (!tx) {
    return {
      ok: false,
      message: 'Transaction could not be found for this gym.',
    };
  }

  if (tx.paymentStatus === 'PAID') {
    return {
      ok: false,
      message: 'Payment has already been confirmed for this transaction.',
    };
  }

  if (input.paymentMethod === 'CASH' && input.outcome === 'PAID') {
    const providedPassword = input.receptionistPassword ?? '';
    if (!providedPassword.trim()) {
      return {
        ok: false,
        message: 'Enter your receptionist password to record this cash payment.',
      };
    }
    if (input.verifyReceptionistPassword) {
      const verified = await input.verifyReceptionistPassword(providedPassword);
      if (!verified) {
        return {
          ok: false,
          message: 'Incorrect receptionist password. Payment was not recorded.',
        };
      }
    }
  }

  const member = data.members.find((item) => item.id === tx.memberId) ?? null;

  tx.paymentMethod = input.paymentMethod;

  if (input.outcome === 'FAILED') {
    tx.paymentStatus = 'FAILED';
    tx.failureReason =
      input.paymentMethod === 'CHAPA'
        ? 'Simulated Chapa payment was declined or failed. Membership remains inactive.'
        : 'Cash collection was cancelled before confirmation. Membership remains inactive.';
    return {
      ok: true,
      transaction: { ...tx },
      updatedMember: member,
      message: tx.failureReason,
      source: 'mock',
    };
  }

  if (input.outcome === 'PENDING') {
    tx.paymentStatus = 'PENDING';
    tx.failureReason = null;
    return {
      ok: true,
      transaction: { ...tx },
      updatedMember: member,
      message: 'Payment remains pending confirmation; membership is not activated yet.',
      source: 'mock',
    };
  }

  // Confirmed PAID -> issue unique receipt (FR-PAY-03) and activate membership (FR-PAY-06).
  const prefix = gymCodePrefix(data.gym.name);
  store.receiptCounter += 1;
  const receiptNumber = `${prefix}-RCP-${store.receiptCounter}`;
  const paidAtIso = now.toISOString();

  const receipt: DeskSalesReceipt = {
    receiptNumber,
    issuedAt: paidAtIso,
    memberName: tx.memberName,
    memberCode: tx.memberCode,
    planName: tx.planName,
    transactionType: tx.transactionType,
    branchName: tx.branchName,
    period: tx.period,
    coverageStartDate: tx.coverageStartDate,
    coverageEndDate: tx.coverageEndDate,
    amount: tx.amount,
    currency: tx.currency,
    paymentMethod: input.paymentMethod,
    reference: tx.reference,
    recordedBy: input.paymentMethod === 'CASH' ? data.receptionistName : 'Chapa Checkout (Demo)',
  };

  tx.paymentStatus = 'PAID';
  tx.failureReason = null;
  tx.paidAt = paidAtIso;
  tx.receipt = receipt;

  if (idemKey) {
    store.idempotency.set(`pay:${idemKey}`, tx.id);
  }

  let updatedMember = member;
  if (member) {
    const daysLeft = daysBetweenDates(now, tx.coverageEndDate);
    const patch = {
      branchName: tx.branchName,
      membershipPlanName: tx.planName,
      membershipStatus: daysLeft <= 3 ? ('EXPIRING_SOON' as const) : ('ACTIVE' as const),
      membershipStartsAt: `${tx.coverageStartDate}T08:00:00.000Z`,
      membershipExpiresAt: `${tx.coverageEndDate}T23:59:59.000Z`,
      daysUntilExpiry: Math.max(0, daysLeft),
    };
    updateMockDeskMemberMembership(data.gym.id, member.id, patch);
    updatedMember = { ...member, ...patch };
  }

  return {
    ok: true,
    transaction: { ...tx },
    updatedMember,
    message: `Payment confirmed (${receiptNumber}). Membership is now active.`,
    source: 'mock',
  };
}
