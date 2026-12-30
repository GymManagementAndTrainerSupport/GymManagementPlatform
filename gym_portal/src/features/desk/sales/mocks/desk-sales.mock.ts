// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Sales, Payment, and Receipt endpoints are not yet implemented in gym_services.
// Consumed only via desk-sales.service.ts.
import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import type { DeskSalesReceipt, DeskSalesTransactionRecord } from '../types/desk-sales.types';

type GymSalesStore = {
  transactions: DeskSalesTransactionRecord[];
  receiptCounter: number;
  idempotency: Map<string, string>;
};

const salesStore: Map<string, GymSalesStore> = ((
  globalThis as { __mockDeskSalesStore?: Map<string, GymSalesStore> }
).__mockDeskSalesStore ??= new Map());

function isoDateDaysOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(10, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function receiptFor(args: {
  receiptNumber: string;
  tx: Omit<DeskSalesTransactionRecord, 'receipt'>;
  recordedBy: string;
}): DeskSalesReceipt {
  return {
    receiptNumber: args.receiptNumber,
    issuedAt: args.tx.paidAt ?? args.tx.createdAt,
    memberName: args.tx.memberName,
    memberCode: args.tx.memberCode,
    planName: args.tx.planName,
    transactionType: args.tx.transactionType,
    branchName: args.tx.branchName,
    period: args.tx.period,
    coverageStartDate: args.tx.coverageStartDate,
    coverageEndDate: args.tx.coverageEndDate,
    amount: args.tx.amount,
    currency: args.tx.currency,
    paymentMethod: args.tx.paymentMethod,
    reference: args.tx.reference,
    recordedBy: args.recordedBy,
  };
}

export function getOrSeedGymSalesStore(options: {
  gymId: string;
  gymName: string;
  receptionistName: string;
  referenceDate: Date;
}): GymSalesStore {
  const existing = salesStore.get(options.gymId);
  if (existing) return existing;

  const isSecondary = options.gymId === 'mock-gym-b';
  const now = options.referenceDate;
  const dataset = createMockDeskMembersDataset({
    gymId: options.gymId,
    gymName: options.gymName,
    referenceDate: now,
  });
  const byCode = new Map(dataset.members.map((m) => [m.memberCode, m]));

  const mkPaid = (
    id: string,
    memberCode: string,
    args: {
      transactionType: DeskSalesTransactionRecord['transactionType'];
      branchId: string;
      branchName: string;
      planId: string;
      planName: string;
      period: 'monthly' | 'yearly';
      amount: number;
      paymentMethod: DeskSalesTransactionRecord['paymentMethod'];
      reference: string;
      receiptNumber: string;
      createdOffsetDays: number;
      startOffsetDays: number;
      endOffsetDays: number;
    }
  ): DeskSalesTransactionRecord => {
    const member = byCode.get(memberCode);
    const createdAt = isoDateDaysOffset(now, args.createdOffsetDays);
    const base: Omit<DeskSalesTransactionRecord, 'receipt'> = {
      id,
      gymId: options.gymId,
      memberId: member?.id ?? `${options.gymId}-${memberCode}`,
      memberName: member?.fullName ?? memberCode,
      memberCode,
      memberPhone: member?.phone ?? '0911000000',
      transactionType: args.transactionType,
      branchId: args.branchId,
      branchName: args.branchName,
      planId: args.planId,
      planName: args.planName,
      period: args.period,
      coverageStartDate: isoDateDaysOffset(now, args.startOffsetDays).slice(0, 10),
      coverageEndDate: isoDateDaysOffset(now, args.endOffsetDays).slice(0, 10),
      amount: args.amount,
      currency: 'ETB',
      paymentMethod: args.paymentMethod,
      paymentStatus: 'PAID',
      reference: args.reference,
      failureReason: null,
      createdAt,
      paidAt: createdAt,
    };
    return {
      ...base,
      receipt: receiptFor({
        receiptNumber: args.receiptNumber,
        tx: base,
        recordedBy: args.paymentMethod === 'CASH' ? options.receptionistName : 'Chapa Online',
      }),
    };
  };

  const seededTransactions: DeskSalesTransactionRecord[] = isSecondary
    ? [
        {
          id: 'tx-b-pending-1',
          gymId: options.gymId,
          memberId: 'desk-mem-b2',
          memberName: 'Martha Solomon',
          memberCode: 'SGB-4210',
          memberPhone: '0912880022',
          transactionType: 'NEW_SALE',
          branchId: 'branch-b-piassa',
          branchName: 'Piassa Branch',
          planId: 'plan-b-piassa-monthly',
          planName: 'Piassa Monthly',
          period: 'monthly',
          coverageStartDate: isoDateDaysOffset(now, 0).slice(0, 10),
          coverageEndDate: isoDateDaysOffset(now, 29).slice(0, 10),
          amount: 1600,
          currency: 'ETB',
          paymentMethod: 'CASH',
          paymentStatus: 'PENDING',
          reference: 'SGB-TX-2001',
          receipt: null,
          failureReason: null,
          createdAt: isoDateDaysOffset(now, 0),
          paidAt: null,
        },
        mkPaid('tx-b-paid-1', 'SGB-3102', {
          transactionType: 'RENEWAL',
          branchId: 'branch-b-piassa',
          branchName: 'Piassa Branch',
          planId: 'plan-b-piassa-monthly',
          planName: 'Piassa Monthly',
          period: 'monthly',
          amount: 1600,
          paymentMethod: 'CASH',
          reference: 'SGB-TX-2000',
          receiptNumber: 'SGB-RCP-2000',
          createdOffsetDays: -10,
          startOffsetDays: -10,
          endOffsetDays: 20,
        }),
      ]
    : [
        {
          id: 'tx-a-pending-1',
          gymId: options.gymId,
          memberId: 'desk-mem-4',
          memberName: 'Hanna Bekele',
          memberCode: 'SGA-2215',
          memberPhone: '0920457819',
          transactionType: 'NEW_SALE',
          branchId: 'branch-a-bole',
          branchName: 'Bole Main Branch',
          planId: 'plan-a-bole-monthly',
          planName: 'Bole Branch Monthly',
          period: 'monthly',
          coverageStartDate: isoDateDaysOffset(now, 0).slice(0, 10),
          coverageEndDate: isoDateDaysOffset(now, 29).slice(0, 10),
          amount: 1800,
          currency: 'ETB',
          paymentMethod: 'CASH',
          paymentStatus: 'PENDING',
          reference: 'SGA-TX-1046',
          receipt: null,
          failureReason: null,
          createdAt: isoDateDaysOffset(now, 0),
          paidAt: null,
        },
        {
          id: 'tx-a-pending-2',
          gymId: options.gymId,
          memberId: 'desk-mem-14',
          memberName: 'Abel Kassahun',
          memberCode: 'SGA-1184',
          memberPhone: '0921908070',
          transactionType: 'NEW_SALE',
          branchId: 'branch-a-bole',
          branchName: 'Bole Main Branch',
          planId: 'plan-a-all-monthly',
          planName: 'All-Branch Monthly',
          period: 'monthly',
          coverageStartDate: isoDateDaysOffset(now, 0).slice(0, 10),
          coverageEndDate: isoDateDaysOffset(now, 29).slice(0, 10),
          amount: 2400,
          currency: 'ETB',
          paymentMethod: 'CHAPA',
          paymentStatus: 'PENDING',
          reference: 'SIM-CHAPA-440219',
          receipt: null,
          failureReason: null,
          createdAt: isoDateDaysOffset(now, 0),
          paidAt: null,
        },
        {
          id: 'tx-a-failed-1',
          gymId: options.gymId,
          memberId: 'desk-mem-8',
          memberName: 'Bereket Abebe',
          memberCode: 'SGA-5473',
          memberPhone: '0941223344',
          transactionType: 'NEW_SALE',
          branchId: 'branch-a-kazanchis',
          branchName: 'Kazanchis Branch',
          planId: 'plan-a-kazanchis-monthly',
          planName: 'Kazanchis Monthly',
          period: 'monthly',
          coverageStartDate: isoDateDaysOffset(now, 0).slice(0, 10),
          coverageEndDate: isoDateDaysOffset(now, 29).slice(0, 10),
          amount: 1700,
          currency: 'ETB',
          paymentMethod: 'CHAPA',
          paymentStatus: 'FAILED',
          reference: 'SIM-CHAPA-440180',
          receipt: null,
          failureReason:
            'Simulated Chapa authorization declined. Retry with Chapa or collect cash.',
          createdAt: isoDateDaysOffset(now, -1),
          paidAt: null,
        },
        mkPaid('tx-a-paid-1', 'SGA-9180', {
          transactionType: 'RENEWAL',
          branchId: 'branch-a-bole',
          branchName: 'Bole Main Branch',
          planId: 'plan-a-all-monthly',
          planName: 'All-Branch Monthly',
          period: 'monthly',
          amount: 2400,
          paymentMethod: 'CASH',
          reference: 'SGA-TX-1044',
          receiptNumber: 'SGA-RCP-1044',
          createdOffsetDays: -5,
          startOffsetDays: -5,
          endOffsetDays: 25,
        }),
        mkPaid('tx-a-paid-2', 'SGA-1937', {
          transactionType: 'RENEWAL',
          branchId: 'branch-a-bole',
          branchName: 'Bole Main Branch',
          planId: 'plan-a-all-monthly',
          planName: 'All-Branch Monthly',
          period: 'monthly',
          amount: 2400,
          paymentMethod: 'CHAPA',
          reference: 'SIM-CHAPA-439812',
          receiptNumber: 'SGA-RCP-1043',
          createdOffsetDays: -9,
          startOffsetDays: -9,
          endOffsetDays: 21,
        }),
        mkPaid('tx-a-paid-3', 'SGA-7742', {
          transactionType: 'NEW_SALE',
          branchId: 'branch-a-bole',
          branchName: 'Bole Main Branch',
          planId: 'plan-a-all-yearly',
          planName: 'All-Branch Yearly',
          period: 'yearly',
          amount: 24000,
          paymentMethod: 'CASH',
          reference: 'SGA-TX-1039',
          receiptNumber: 'SGA-RCP-1039',
          createdOffsetDays: -14,
          startOffsetDays: -115,
          endOffsetDays: 250,
        }),
        mkPaid('tx-a-paid-4', 'SGA-6604', {
          transactionType: 'RENEWAL',
          branchId: 'branch-a-kazanchis',
          branchName: 'Kazanchis Branch',
          planId: 'plan-a-kazanchis-monthly',
          planName: 'Kazanchis Monthly',
          period: 'monthly',
          amount: 1700,
          paymentMethod: 'CASH',
          reference: 'SGA-TX-1035',
          receiptNumber: 'SGA-RCP-1035',
          createdOffsetDays: -12,
          startOffsetDays: -12,
          endOffsetDays: 18,
        }),
      ];

  const store: GymSalesStore = {
    transactions: seededTransactions,
    receiptCounter: isSecondary ? 2001 : 1046,
    idempotency: new Map(),
  };
  salesStore.set(options.gymId, store);
  return store;
}

export function resetMockDeskSalesForTest(): void {
  salesStore.clear();
}
