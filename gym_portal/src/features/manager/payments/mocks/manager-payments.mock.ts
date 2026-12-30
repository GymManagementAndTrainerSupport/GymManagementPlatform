// Development mock data for Manager Payments reusing the Receptionist Sales store.
// Strictly excludes SaaS Platform Subscription payments (Owner Portal scope).
import { getOrSeedGymSalesStore } from '@/features/desk/sales/mocks/desk-sales.mock';
import { computePaymentsSummary } from '../lib/manager-payments-rules';
import type {
  ManagerPaymentHistoryEvent,
  ManagerPaymentRecord,
  ManagerPaymentStatus,
  ManagerPaymentVoidInfo,
  ManagerPaymentsData,
} from '../types/manager-payments.types';

const voidOverlayStore: Map<string, ManagerPaymentVoidInfo> = ((
  globalThis as { __mockManagerPaymentVoids?: Map<string, ManagerPaymentVoidInfo> }
).__mockManagerPaymentVoids ??= new Map());

export function recordMockPaymentVoid(
  gymId: string,
  paymentId: string,
  voidInfo: ManagerPaymentVoidInfo
): void {
  voidOverlayStore.set(`${gymId}:${paymentId}`, voidInfo);
}

export function resetMockManagerPaymentsForTest(): void {
  voidOverlayStore.clear();
}

function isoDayOffset(baseDate: Date, offsetDays: number, hourUtc = 10): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(hourUtc, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function mapDeskStatus(status: 'PENDING' | 'PAID' | 'FAILED'): ManagerPaymentStatus {
  if (status === 'PAID') return 'SUCCESSFUL';
  return status;
}

function buildHistory(params: {
  id: string;
  baseStatus: ManagerPaymentStatus;
  amount: number;
  methodLabel: string;
  createdAt: string;
  paidAt: string | null;
  failureReason: string | null;
  recordedBy: string;
  voidInfo: ManagerPaymentVoidInfo | null;
}): ManagerPaymentHistoryEvent[] {
  const events: ManagerPaymentHistoryEvent[] = [
    {
      id: `${params.id}-ev-init`,
      status: 'PENDING',
      title: 'Payment initiated',
      detail: `${params.methodLabel} payment created for ETB ${params.amount.toLocaleString('en-US')}.`,
      actorName: params.recordedBy,
      occurredAt: params.createdAt,
    },
  ];

  if (params.baseStatus === 'SUCCESSFUL' || (params.voidInfo && params.paidAt)) {
    events.push({
      id: `${params.id}-ev-paid`,
      status: 'SUCCESSFUL',
      title: 'Payment confirmed',
      detail: `${params.methodLabel} transaction confirmed and recorded.`,
      actorName: params.recordedBy,
      occurredAt: params.paidAt ?? params.createdAt,
    });
  } else if (params.baseStatus === 'FAILED') {
    events.push({
      id: `${params.id}-ev-fail`,
      status: 'FAILED',
      title: 'Payment failed',
      detail: params.failureReason ?? 'Provider declined or timed out.',
      actorName: 'Payment Gateway',
      occurredAt: params.createdAt,
    });
  }

  if (params.voidInfo) {
    events.push({
      id: `${params.id}-ev-void`,
      status: 'VOIDED',
      title: 'Payment voided',
      detail: params.voidInfo.reason,
      actorName: params.voidInfo.voidedByName,
      occurredAt: params.voidInfo.voidedAt,
    });
  }

  return events;
}

export function createMockManagerPaymentsData(
  options: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): ManagerPaymentsData {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondary = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondary ? 'Sample Gym B' : 'Sample Gym A');

  const salesStore = getOrSeedGymSalesStore({
    gymId,
    gymName,
    receptionistName: 'Hana Receptionist',
    referenceDate: now,
  });

  const fromSales: ManagerPaymentRecord[] = salesStore.transactions.map((tx) => {
    const baseStatus = mapDeskStatus(tx.paymentStatus);
    const voidInfo = voidOverlayStore.get(`${gymId}:${tx.id}`) ?? null;
    const status: ManagerPaymentStatus = voidInfo ? 'VOIDED' : baseStatus;
    const recordedBy = tx.receipt?.recordedBy ?? 'Hana Receptionist';
    const methodLabel = tx.paymentMethod === 'CHAPA' ? 'Chapa' : 'Cash';

    return {
      id: tx.id,
      gymId: tx.gymId,
      reference: tx.reference,
      memberId: tx.memberId,
      memberName: tx.memberName,
      memberCode: tx.memberCode,
      memberPhone: tx.memberPhone,
      purpose: tx.transactionType === 'RENEWAL' ? 'Membership Renewal' : 'New Membership',
      planName: tx.planName,
      branchName: tx.branchName,
      coverageStartDate: tx.coverageStartDate,
      coverageEndDate: tx.coverageEndDate,
      amount: tx.amount,
      currency: 'ETB',
      paymentMethod: tx.paymentMethod,
      status,
      receiptNumber: tx.receipt?.receiptNumber ?? null,
      failureReason: tx.failureReason,
      createdAt: tx.createdAt,
      paidAt: tx.paidAt,
      voidInfo,
      history: buildHistory({
        id: tx.id,
        baseStatus,
        amount: tx.amount,
        methodLabel,
        createdAt: tx.createdAt,
        paidAt: tx.paidAt,
        failureReason: tx.failureReason,
        recordedBy,
        voidInfo,
      }),
    };
  });

  const extras: ManagerPaymentRecord[] = isSecondary
    ? []
    : [
        {
          id: 'mgr-pay-extra-voided',
          gymId,
          reference: 'TX-CSH-261209-118',
          memberId: 'desk-mem-2',
          memberName: 'Abel Tesfaye',
          memberCode: 'SGA-1937',
          memberPhone: '0911223344',
          purpose: 'New Membership',
          planName: 'Bole Branch Monthly',
          branchName: 'Bole Main Branch',
          coverageStartDate: isoDayOffset(now, -22).slice(0, 10),
          coverageEndDate: isoDayOffset(now, 7).slice(0, 10),
          amount: 1800,
          currency: 'ETB',
          paymentMethod: 'CASH',
          status: 'VOIDED',
          receiptNumber: 'RCP-2026-0094',
          failureReason: null,
          createdAt: isoDayOffset(now, -22, 9),
          paidAt: isoDayOffset(now, -22, 9),
          voidInfo: {
            voidedAt: isoDayOffset(now, -21, 14),
            reason: 'Duplicate cash entry recorded at shift handover.',
            voidedByName: 'Sara Manager',
          },
          history: buildHistory({
            id: 'mgr-pay-extra-voided',
            baseStatus: 'SUCCESSFUL',
            amount: 1800,
            methodLabel: 'Cash',
            createdAt: isoDayOffset(now, -22, 9),
            paidAt: isoDayOffset(now, -22, 9),
            failureReason: null,
            recordedBy: 'Selamawit Bekele',
            voidInfo: {
              voidedAt: isoDayOffset(now, -21, 14),
              reason: 'Duplicate cash entry recorded at shift handover.',
              voidedByName: 'Sara Manager',
            },
          }),
        },
        (() => {
          const id = 'mgr-pay-extra-chapa-1';
          const voidInfo = voidOverlayStore.get(`${gymId}:${id}`) ?? null;
          const createdAt = isoDayOffset(now, -16, 11);
          return {
            id,
            gymId,
            reference: 'CHP-261214-882',
            memberId: 'desk-mem-3',
            memberName: 'Bethelhem Alemu',
            memberCode: 'SGA-3042',
            memberPhone: '0911556677',
            purpose: 'Membership Renewal',
            planName: 'All-Branch Yearly',
            branchName: 'Bole Main Branch',
            coverageStartDate: isoDayOffset(now, -16).slice(0, 10),
            coverageEndDate: isoDayOffset(now, 349).slice(0, 10),
            amount: 24000,
            currency: 'ETB' as const,
            paymentMethod: 'CHAPA' as const,
            status: voidInfo ? ('VOIDED' as const) : ('SUCCESSFUL' as const),
            receiptNumber: 'RCP-2026-0098',
            failureReason: null,
            createdAt,
            paidAt: createdAt,
            voidInfo,
            history: buildHistory({
              id,
              baseStatus: 'SUCCESSFUL',
              amount: 24000,
              methodLabel: 'Chapa',
              createdAt,
              paidAt: createdAt,
              failureReason: null,
              recordedBy: 'Chapa Checkout',
              voidInfo,
            }),
          };
        })(),
        (() => {
          const id = 'mgr-pay-extra-locker-1';
          const voidInfo = voidOverlayStore.get(`${gymId}:${id}`) ?? null;
          const createdAt = isoDayOffset(now, -10, 13);
          return {
            id,
            gymId,
            reference: 'TX-CSH-261220-405',
            memberId: 'desk-mem-1',
            memberName: 'Mekdes Member',
            memberCode: 'SGA-4821',
            memberPhone: '0911000206',
            purpose: 'Locker Rental',
            planName: 'Monthly Standard Locker',
            branchName: 'Bole Main Branch',
            coverageStartDate: isoDayOffset(now, -10).slice(0, 10),
            coverageEndDate: isoDayOffset(now, 20).slice(0, 10),
            amount: 450,
            currency: 'ETB' as const,
            paymentMethod: 'CASH' as const,
            status: voidInfo ? ('VOIDED' as const) : ('SUCCESSFUL' as const),
            receiptNumber: 'RCP-2026-0102',
            failureReason: null,
            createdAt,
            paidAt: createdAt,
            voidInfo,
            history: buildHistory({
              id,
              baseStatus: 'SUCCESSFUL',
              amount: 450,
              methodLabel: 'Cash',
              createdAt,
              paidAt: createdAt,
              failureReason: null,
              recordedBy: 'Hana Receptionist',
              voidInfo,
            }),
          };
        })(),
      ];

  const payments = [...fromSales, ...extras].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    gym: { id: gymId, name: gymName },
    payments,
    summary: computePaymentsSummary(payments),
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
