import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMockDeskMembersForTest } from '@/features/desk/members/mocks/desk-members.mock';
import {
  getDeskMembers,
  registerDeskMember,
} from '@/features/desk/members/services/desk-members.service';
import {
  DEFAULT_DESK_SALES_QUERY,
  applyDeskSalesQuery,
  evaluateDeskRenewalEligibility,
} from '../lib/sales-rules';
import { resetMockDeskSalesForTest } from '../mocks/desk-sales.mock';
import {
  DeskSalesUnavailableError,
  collectDeskPayment,
  getDeskSalesData,
  initiateDeskSale,
} from '../services/desk-sales.service';

const fixedNow = new Date('2026-12-29T10:00:00.000Z');

describe('receptionist sales service, renewal rules, payments, and receipts', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskMembersForTest();
    resetMockDeskSalesForTest();
  });

  afterEach(() => {
    resetMockDeskMembersForTest();
    resetMockDeskSalesForTest();
    vi.unstubAllEnvs();
  });

  it('scopes transactions and catalog strictly to the active gym and rejects disabled mock mode', async () => {
    const gymA = await getDeskSalesData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const gymB = await getDeskSalesData({ gymId: 'mock-gym-b', referenceDate: fixedNow });

    expect(gymA.transactions.every((tx) => tx.gymId === 'mock-gym-a')).toBe(true);
    expect(gymB.transactions.every((tx) => tx.gymId === 'mock-gym-b')).toBe(true);

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskSalesData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskSalesUnavailableError);
  });

  it('keeps new sales Pending until cash payment confirms, then activates membership and issues a unique receipt (FR-MEM-07, FR-PAY-01..06)', async () => {
    // Deactivated member account is blocked from purchasing a plan
    const blocked = await initiateDeskSale(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        memberId: 'desk-mem-13', // Meron Assefa (DEACTIVATED)
        transactionType: 'NEW_SALE',
        branchId: 'branch-a-bole',
        planId: 'plan-a-all-monthly',
        startDate: '2026-12-29',
        paymentMethod: 'CASH',
      }
    );
    expect(blocked.ok).toBe(false);

    // Register a new walk-in member without an initial plan, then initiate a New Sale
    const registered = await registerDeskMember(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        fullName: 'Almaz Tesfaye',
        phone: '0911771122',
        email: '',
        gender: 'FEMALE',
        dateOfBirth: '1997-04-12',
        branchId: 'branch-a-bole',
        inviteMethod: 'PHONE',
        assignedTrainerId: '',
        sellPlan: false,
        planId: '',
        startDate: '2026-12-29',
      }
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;

    const initiated = await initiateDeskSale(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        memberId: registered.member.id,
        transactionType: 'NEW_SALE',
        branchId: 'branch-a-bole',
        planId: 'plan-a-all-monthly',
        startDate: '2026-12-29',
        paymentMethod: 'CASH',
        idempotencyKey: 'init-new-sale-1',
      }
    );

    expect(initiated.ok).toBe(true);
    if (!initiated.ok) return;

    expect(initiated.transaction.transactionType).toBe('NEW_SALE');
    expect(initiated.transaction.paymentStatus).toBe('PENDING');
    expect(initiated.transaction.receipt).toBeNull();
    expect(initiated.transaction.coverageStartDate).toBe('2026-12-29');
    expect(initiated.transaction.coverageEndDate).toBe('2027-01-28');
    expect(initiated.updatedMember.membershipStatus).toBe('PENDING');

    // Duplicate initiation with same Idempotency-Key returns same tx without duplication
    const replayedInit = await initiateDeskSale(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        memberId: registered.member.id,
        transactionType: 'NEW_SALE',
        branchId: 'branch-a-bole',
        planId: 'plan-a-all-monthly',
        startDate: '2026-12-29',
        paymentMethod: 'CASH',
        idempotencyKey: 'init-new-sale-1',
      }
    );
    expect(replayedInit.ok).toBe(true);
    if (replayedInit.ok) {
      expect(replayedInit.transaction.id).toBe(initiated.transaction.id);
    }

    // Missing or wrong receptionist password refuses cash payment and keeps membership pending
    const missingPwd = await collectDeskPayment(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        transactionId: initiated.transaction.id,
        paymentMethod: 'CASH',
        outcome: 'PAID',
        receptionistPassword: '',
      }
    );
    expect(missingPwd.ok).toBe(false);

    const wrongPwd = await collectDeskPayment(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        transactionId: initiated.transaction.id,
        paymentMethod: 'CASH',
        outcome: 'PAID',
        receptionistPassword: 'wrong-password',
        verifyReceptionistPassword: async (pwd) => pwd === '12345678',
      }
    );
    expect(wrongPwd.ok).toBe(false);

    // Record cash payment with valid receptionist password -> activates membership + issues receipt
    const paid = await collectDeskPayment(
      {
        gymId: 'mock-gym-a',
        gymName: 'Sample Gym A',
        receptionistName: 'Hana Receptionist',
        referenceDate: fixedNow,
      },
      {
        transactionId: initiated.transaction.id,
        paymentMethod: 'CASH',
        outcome: 'PAID',
        idempotencyKey: 'pay-cash-1',
        receptionistPassword: '12345678',
        verifyReceptionistPassword: async (pwd) => pwd === '12345678',
      }
    );

    expect(paid.ok).toBe(true);
    if (!paid.ok) return;
    expect(paid.transaction.paymentStatus).toBe('PAID');
    expect(paid.transaction.receipt?.receiptNumber).toMatch(/^SGA-RCP-\d+$/);
    expect(paid.transaction.receipt?.memberCode).toBe(registered.member.memberCode);
    expect(paid.transaction.receipt?.recordedBy).toBe('Hana Receptionist');
    expect(paid.updatedMember?.membershipStatus).toBe('ACTIVE');

    // Verify change persists in Receptionist Members lookup too
    const membersAfter = await getDeskMembers({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const almaz = membersAfter.members.find((m) => m.id === registered.member.id);
    expect(almaz?.membershipStatus).toBe('ACTIVE');
    expect(almaz?.membershipPlanName).toBe('All-Branch Monthly');

    // Attempting to collect again on already-PAID tx is refused
    const duplicateCollect = await collectDeskPayment(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        transactionId: initiated.transaction.id,
        paymentMethod: 'CASH',
        outcome: 'PAID',
      }
    );
    expect(duplicateCollect.ok).toBe(false);
  });

  it('keeps memberships inactive when Chapa fails or stays pending, and supports retry to Paid', async () => {
    const failedPending = await collectDeskPayment(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        transactionId: 'tx-a-pending-2', // Abel Kassahun (SGA-1184, Chapa)
        paymentMethod: 'CHAPA',
        outcome: 'FAILED',
      }
    );
    expect(failedPending.ok).toBe(true);
    if (!failedPending.ok) return;
    expect(failedPending.transaction.paymentStatus).toBe('FAILED');
    expect(failedPending.transaction.receipt).toBeNull();
    expect(failedPending.updatedMember?.membershipStatus).toBe('PENDING');

    const retriedPaid = await collectDeskPayment(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        transactionId: 'tx-a-pending-2',
        paymentMethod: 'CHAPA',
        outcome: 'PAID',
      }
    );
    expect(retriedPaid.ok).toBe(true);
    if (!retriedPaid.ok) return;
    expect(retriedPaid.transaction.paymentStatus).toBe('PAID');
    expect(retriedPaid.transaction.receipt?.receiptNumber).toMatch(/^SGA-RCP-\d+$/);
    expect(retriedPaid.updatedMember?.membershipStatus).toBe('ACTIVE');
  });

  it('enforces SRS FR-MEM-09 renewal dates and blocks ineligible pending/cancelled renewals', async () => {
    const data = await getDeskSalesData({ gymId: 'mock-gym-a', referenceDate: fixedNow });

    // Expiring soon member (Mekdes, expires in 2 days = 2026-12-31) -> renewal starts 2027-01-01
    const mekdes = data.members.find((m) => m.memberCode === 'SGA-4821')!;
    const mekdesEligibility = evaluateDeskRenewalEligibility(mekdes, fixedNow);
    expect(mekdesEligibility.eligible).toBe(true);
    expect(mekdesEligibility.suggestedStartDate).toBe('2027-01-01');

    // Expired member (Biniyam) -> renewal starts today (2026-12-29)
    const biniyam = data.members.find((m) => m.memberCode === 'SGA-3058')!;
    const biniyamEligibility = evaluateDeskRenewalEligibility(biniyam, fixedNow);
    expect(biniyamEligibility.eligible).toBe(true);
    expect(biniyamEligibility.suggestedStartDate).toBe('2026-12-29');

    // Pending member (Hanna) -> blocked so duplicate pending renewal is not created
    const hanna = data.members.find((m) => m.memberCode === 'SGA-2215')!;
    expect(evaluateDeskRenewalEligibility(hanna, fixedNow).eligible).toBe(false);

    // Search and filter transactions
    const receiptsMatch = applyDeskSalesQuery(data.transactions, {
      ...DEFAULT_DESK_SALES_QUERY,
      search: 'SGA-RCP-1044',
    });
    expect(receiptsMatch).toHaveLength(1);
    expect(receiptsMatch[0]?.memberCode).toBe('SGA-9180');

    const renewalsOnly = applyDeskSalesQuery(data.transactions, {
      ...DEFAULT_DESK_SALES_QUERY,
      type: 'RENEWAL',
      status: 'PAID',
    });
    expect(
      renewalsOnly.every((tx) => tx.transactionType === 'RENEWAL' && tx.paymentStatus === 'PAID')
    ).toBe(true);
  });
});
