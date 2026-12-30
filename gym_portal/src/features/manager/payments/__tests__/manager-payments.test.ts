import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PAYMENTS_QUERY,
  canVoidPayment,
  computePaymentsSummary,
  filterAndSortPayments,
  isPaymentsFiltered,
  validateVoidReason,
} from '../lib/manager-payments-rules';
import { resetMockManagerPaymentsForTest } from '../mocks/manager-payments.mock';
import {
  ManagerPaymentsUnavailableError,
  getManagerPaymentsData,
  voidManagerPayment,
} from '../services/manager-payments.service';
import type { ManagerPaymentRecord } from '../types/manager-payments.types';

const REF_DATE = new Date('2026-12-30T12:00:00Z');

describe('manager payments rules', () => {
  it('only allows voiding successful payments', () => {
    expect(canVoidPayment('SUCCESSFUL')).toBe(true);
    expect(canVoidPayment('PENDING')).toBe(false);
    expect(canVoidPayment('FAILED')).toBe(false);
    expect(canVoidPayment('VOIDED')).toBe(false);
  });

  it('validates void reasons accurately', () => {
    expect(validateVoidReason('')).toBeTruthy();
    expect(validateVoidReason('   ')).toBeTruthy();
    expect(validateVoidReason('abc')).toBeTruthy();
    expect(validateVoidReason('a'.repeat(301))).toBeTruthy();
    expect(validateVoidReason('Duplicate cash entry recorded')).toBeNull();
  });

  it('computes summary excluding pending, failed, and voided payments from revenue', () => {
    const sample = [
      { id: '1', status: 'SUCCESSFUL', amount: 1800 },
      { id: '2', status: 'SUCCESSFUL', amount: 2400 },
      { id: '3', status: 'PENDING', amount: 5000 },
      { id: '4', status: 'FAILED', amount: 3000 },
      { id: '5', status: 'VOIDED', amount: 1500 },
    ] as ManagerPaymentRecord[];

    expect(computePaymentsSummary(sample)).toEqual({
      totalCollectedRevenue: 4200,
      successfulPaymentsCount: 2,
      pendingPaymentsCount: 1,
      failedPaymentsCount: 1,
    });
  });

  it('detects whether any filter is active', () => {
    expect(isPaymentsFiltered(DEFAULT_PAYMENTS_QUERY)).toBe(false);
    expect(isPaymentsFiltered({ ...DEFAULT_PAYMENTS_QUERY, search: 'abel' })).toBe(true);
    expect(isPaymentsFiltered({ ...DEFAULT_PAYMENTS_QUERY, status: 'VOIDED' })).toBe(true);
    expect(isPaymentsFiltered({ ...DEFAULT_PAYMENTS_QUERY, method: 'CHAPA' })).toBe(true);
    expect(isPaymentsFiltered({ ...DEFAULT_PAYMENTS_QUERY, dateFrom: '2026-12-01' })).toBe(true);
    expect(isPaymentsFiltered({ ...DEFAULT_PAYMENTS_QUERY, dateTo: '2026-12-31' })).toBe(true);
  });
});

describe('manager payments service & filters', () => {
  beforeEach(() => {
    resetMockManagerPaymentsForTest();
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockManagerPaymentsForTest();
  });

  it('throws ManagerPaymentsUnavailableError when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getManagerPaymentsData({ gymId: 'mock-gym-a', referenceDate: REF_DATE })
    ).rejects.toBeInstanceOf(ManagerPaymentsUnavailableError);
    await expect(
      voidManagerPayment(
        { gymId: 'mock-gym-a', referenceDate: REF_DATE },
        'mgr-pay-extra-chapa-1',
        'Test void reason'
      )
    ).rejects.toBeInstanceOf(ManagerPaymentsUnavailableError);
  });

  it('filters by member name, hyphenless member code, reference, status, method, and date range', async () => {
    const data = await getManagerPaymentsData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });

    const byName = filterAndSortPayments(data.payments, {
      ...DEFAULT_PAYMENTS_QUERY,
      search: 'bethelhem',
    });
    expect(byName.some((p) => p.id === 'mgr-pay-extra-chapa-1')).toBe(true);

    const byCode = filterAndSortPayments(data.payments, {
      ...DEFAULT_PAYMENTS_QUERY,
      search: 'sga3042',
    });
    expect(byCode.some((p) => p.id === 'mgr-pay-extra-chapa-1')).toBe(true);

    const byRef = filterAndSortPayments(data.payments, {
      ...DEFAULT_PAYMENTS_QUERY,
      search: 'TX-CSH-261220-405',
    });
    expect(byRef.map((p) => p.id)).toEqual(['mgr-pay-extra-locker-1']);

    const byStatus = filterAndSortPayments(data.payments, {
      ...DEFAULT_PAYMENTS_QUERY,
      status: 'VOIDED',
    });
    expect(byStatus.length).toBeGreaterThanOrEqual(1);
    expect(byStatus.every((p) => p.status === 'VOIDED')).toBe(true);

    const byMethod = filterAndSortPayments(data.payments, {
      ...DEFAULT_PAYMENTS_QUERY,
      method: 'CHAPA',
    });
    expect(byMethod.length).toBeGreaterThanOrEqual(1);
    expect(byMethod.every((p) => p.paymentMethod === 'CHAPA')).toBe(true);

    const targetDate = '2026-12-20';
    const byDate = filterAndSortPayments(data.payments, {
      ...DEFAULT_PAYMENTS_QUERY,
      dateFrom: targetDate,
      dateTo: targetDate,
    });
    expect(byDate.map((p) => p.id)).toContain('mgr-pay-extra-locker-1');
    expect(byDate.every((p) => p.createdAt.slice(0, 10) === targetDate)).toBe(true);
  });

  it('voids an eligible payment, updates summary, preserves original info, and appends history', async () => {
    const before = await getManagerPaymentsData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });
    const target = before.payments.find((p) => p.id === 'mgr-pay-extra-locker-1');
    expect(target?.status).toBe('SUCCESSFUL');
    if (!target) return;

    const result = await voidManagerPayment(
      { gymId: 'mock-gym-a', actorName: 'Sara Manager', referenceDate: REF_DATE },
      target.id,
      'Entered against the wrong member code.'
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.payment.status).toBe('VOIDED');
    expect(result.payment.amount).toBe(target.amount);
    expect(result.payment.reference).toBe(target.reference);
    expect(result.payment.memberCode).toBe(target.memberCode);
    expect(result.payment.voidInfo?.voidedByName).toBe('Sara Manager');
    expect(result.payment.voidInfo?.reason).toBe('Entered against the wrong member code.');
    expect(result.payment.history.at(-1)?.status).toBe('VOIDED');
    expect(result.summary.totalCollectedRevenue).toBe(
      before.summary.totalCollectedRevenue - target.amount
    );
    expect(result.summary.successfulPaymentsCount).toBe(before.summary.successfulPaymentsCount - 1);
  });

  it('rejects double-voiding, non-successful payments, invalid reasons, and cross-gym access', async () => {
    const data = await getManagerPaymentsData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });

    // Short reason
    const badReason = await voidManagerPayment(
      { gymId: 'mock-gym-a', referenceDate: REF_DATE },
      'mgr-pay-extra-chapa-1',
      'no'
    );
    expect(badReason.ok).toBe(false);
    if (!badReason.ok) expect(badReason.fieldError).toBeTruthy();

    // Already voided
    const alreadyVoided = await voidManagerPayment(
      { gymId: 'mock-gym-a', referenceDate: REF_DATE },
      'mgr-pay-extra-voided',
      'Attempting to void again'
    );
    expect(alreadyVoided.ok).toBe(false);

    // Pending or failed
    const nonSuccess = data.payments.find((p) => p.status === 'PENDING' || p.status === 'FAILED');
    if (nonSuccess) {
      const rejected = await voidManagerPayment(
        { gymId: 'mock-gym-a', referenceDate: REF_DATE },
        nonSuccess.id,
        'Cannot void pending or failed'
      );
      expect(rejected.ok).toBe(false);
    }

    // Cross-gym scope isolation
    const crossGym = await voidManagerPayment(
      { gymId: 'mock-gym-b', referenceDate: REF_DATE },
      'mgr-pay-extra-chapa-1',
      'Cross-gym void attempt'
    );
    expect(crossGym.ok).toBe(false);
  });
});
