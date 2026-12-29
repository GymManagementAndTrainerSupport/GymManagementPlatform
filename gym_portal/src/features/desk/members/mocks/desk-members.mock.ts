// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Member lookup endpoints are not yet implemented in gym_services.
// Never imported directly by UI components; consumed only via desk-members.service.ts.
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';
import type {
  DeskAccountStatus,
  DeskBranchOption,
  DeskMemberGender,
  DeskMemberRecord,
  DeskMembersDataset,
  DeskPlanOption,
  DeskTrainerOption,
} from '../types/desk-members.types';

const registeredStore: Map<string, DeskMemberRecord[]> = ((
  globalThis as { __mockDeskRegisteredMembers?: Map<string, DeskMemberRecord[]> }
).__mockDeskRegisteredMembers ??= new Map());

const memberPatchStore: Map<string, Partial<DeskMemberRecord>> = ((
  globalThis as { __mockDeskMemberPatches?: Map<string, Partial<DeskMemberRecord>> }
).__mockDeskMemberPatches ??= new Map());

export function appendMockDeskMember(record: DeskMemberRecord): void {
  const existing = registeredStore.get(record.gymId) ?? [];
  registeredStore.set(record.gymId, [record, ...existing]);
}

export function updateMockDeskMemberMembership(
  gymId: string,
  memberId: string,
  patch: Partial<
    Pick<
      DeskMemberRecord,
      | 'branchName'
      | 'membershipPlanName'
      | 'membershipStatus'
      | 'membershipStartsAt'
      | 'membershipExpiresAt'
      | 'daysUntilExpiry'
    >
  >
): void {
  const key = `${gymId}:${memberId}`;
  const existing = memberPatchStore.get(key) ?? {};
  memberPatchStore.set(key, { ...existing, ...patch });
}

export function resetMockDeskMembersForTest(): void {
  registeredStore.clear();
  memberPatchStore.clear();
}

function isoDayOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(12, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

export function createMockDeskMembersDataset(
  options: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): DeskMembersDataset {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondaryGym = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondaryGym ? 'Sample Gym B' : 'Sample Gym A');

  const row = (
    targetGymId: string,
    args: {
      id: string;
      memberCode: string;
      fullName: string;
      phone: string;
      email: string | null;
      gender: DeskMemberGender;
      dateOfBirth: string | null;
      accountStatus?: DeskAccountStatus;
      branchName: string;
      planName: string | null;
      status: SharedMembershipStatus;
      startOffsetDays: number | null;
      expiryOffsetDays: number | null;
      trainerName?: string | null;
      avatarUrl?: string | null;
    }
  ): DeskMemberRecord => ({
    id: args.id,
    gymId: targetGymId,
    memberCode: args.memberCode,
    fullName: args.fullName,
    avatarUrl: args.avatarUrl ?? null,
    phone: args.phone,
    email: args.email,
    gender: args.gender,
    dateOfBirth: args.dateOfBirth,
    accountStatus: args.accountStatus ?? 'ACTIVE',
    branchName: args.branchName,
    membershipPlanName: args.planName,
    membershipStatus: args.status,
    membershipStartsAt:
      args.startOffsetDays !== null ? isoDayOffset(now, args.startOffsetDays) : null,
    membershipExpiresAt:
      args.expiryOffsetDays !== null ? isoDayOffset(now, args.expiryOffsetDays) : null,
    daysUntilExpiry: args.expiryOffsetDays,
    assignedTrainerName: args.trainerName ?? null,
  });

  const allRecords: DeskMemberRecord[] = [
    row('mock-gym-a', {
      id: 'desk-mem-1',
      memberCode: 'SGA-4821',
      fullName: 'Mekdes Member',
      phone: '0911000206',
      email: 'member@gmail.com',
      gender: 'FEMALE',
      dateOfBirth: '1998-05-14',
      branchName: 'Bole Main Branch',
      planName: 'All-Branch Monthly',
      status: 'EXPIRING_SOON',
      startOffsetDays: -28,
      expiryOffsetDays: 2,
      trainerName: 'Yonas Trainer',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-2',
      memberCode: 'SGA-1937',
      fullName: 'Dawit Tesfaye',
      phone: '0911240812',
      email: 'dawit.tesfaye@example.com',
      gender: 'MALE',
      dateOfBirth: '1994-11-03',
      branchName: 'Bole Main Branch',
      planName: 'All-Branch Monthly',
      status: 'ACTIVE',
      startOffsetDays: -9,
      expiryOffsetDays: 21,
      trainerName: 'Yonas Trainer',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-3',
      memberCode: 'SGA-6604',
      fullName: 'Samuel Kebede',
      phone: '0913885120',
      email: 'samuel.k@example.com',
      gender: 'MALE',
      dateOfBirth: '1991-02-19',
      branchName: 'Kazanchis Branch',
      planName: 'Kazanchis Monthly',
      status: 'ACTIVE',
      startOffsetDays: -12,
      expiryOffsetDays: 18,
      trainerName: 'Yonas Trainer',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-4',
      memberCode: 'SGA-2215',
      fullName: 'Hanna Bekele',
      phone: '0920457819',
      email: null,
      gender: 'FEMALE',
      dateOfBirth: '2000-08-22',
      accountStatus: 'PENDING_FIRST_LOGIN',
      branchName: 'Bole Main Branch',
      planName: 'Bole Branch Monthly',
      status: 'PENDING',
      startOffsetDays: null,
      expiryOffsetDays: null,
    }),
    row('mock-gym-a', {
      id: 'desk-mem-5',
      memberCode: 'SGA-7742',
      fullName: 'Selamawit Girma',
      phone: '0911564321',
      email: 'selam.g@example.com',
      gender: 'FEMALE',
      dateOfBirth: '1996-01-30',
      branchName: 'Bole Main Branch',
      planName: 'All-Branch Yearly',
      status: 'ACTIVE',
      startOffsetDays: -115,
      expiryOffsetDays: 250,
      trainerName: 'Yonas Trainer',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-6',
      memberCode: 'SGA-3058',
      fullName: 'Biniyam Tadesse',
      phone: '0912334455',
      email: 'biniyam.t@example.com',
      gender: 'MALE',
      dateOfBirth: '1989-07-11',
      branchName: 'Kazanchis Branch',
      planName: 'All-Branch Monthly',
      status: 'EXPIRED',
      startOffsetDays: -38,
      expiryOffsetDays: -8,
      trainerName: 'Tigist Coach',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-7',
      memberCode: 'SGA-9180',
      fullName: 'Liya Hailu',
      phone: '0933789012',
      email: 'liya.h@example.com',
      gender: 'FEMALE',
      dateOfBirth: '1997-09-09',
      branchName: 'Bole Main Branch',
      planName: 'All-Branch Monthly',
      status: 'ACTIVE',
      startOffsetDays: -5,
      expiryOffsetDays: 25,
      trainerName: 'Yonas Trainer',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-8',
      memberCode: 'SGA-5473',
      fullName: 'Bereket Abebe',
      phone: '0941223344',
      email: null,
      gender: 'MALE',
      dateOfBirth: '1993-04-27',
      accountStatus: 'PENDING_FIRST_LOGIN',
      branchName: 'Kazanchis Branch',
      planName: 'Kazanchis Monthly',
      status: 'PENDING',
      startOffsetDays: null,
      expiryOffsetDays: null,
    }),
    row('mock-gym-a', {
      id: 'desk-mem-9',
      memberCode: 'SGA-8044',
      fullName: 'Rahel Mulugeta',
      phone: '0911778899',
      email: 'rahel.m@example.com',
      gender: 'FEMALE',
      dateOfBirth: '1995-12-01',
      branchName: 'Bole Main Branch',
      planName: 'Bole Branch Monthly',
      status: 'ACTIVE',
      startOffsetDays: -14,
      expiryOffsetDays: 16,
    }),
    row('mock-gym-a', {
      id: 'desk-mem-10',
      memberCode: 'SGA-4419',
      fullName: 'Yohannes Desta',
      phone: '0922665544',
      email: 'yohannes.d@example.com',
      gender: 'MALE',
      dateOfBirth: '1992-03-17',
      branchName: 'Kazanchis Branch',
      planName: 'All-Branch Monthly',
      status: 'EXPIRING_SOON',
      startOffsetDays: -27,
      expiryOffsetDays: 3,
      trainerName: 'Tigist Coach',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-11',
      memberCode: 'SGA-2901',
      fullName: 'Tigist Worku',
      phone: '0914998877',
      email: 'tigist.w@example.com',
      gender: 'FEMALE',
      dateOfBirth: '1999-06-25',
      branchName: 'Bole Main Branch',
      planName: 'Bole Branch Monthly',
      status: 'EXPIRED',
      startOffsetDays: -45,
      expiryOffsetDays: -15,
    }),
    row('mock-gym-a', {
      id: 'desk-mem-12',
      memberCode: 'SGA-6312',
      fullName: 'Natnael Fikre',
      phone: '0918445566',
      email: 'natnael.f@example.com',
      gender: 'MALE',
      dateOfBirth: '1990-10-08',
      branchName: 'Bole Main Branch',
      planName: 'All-Branch Yearly',
      status: 'ACTIVE',
      startOffsetDays: -60,
      expiryOffsetDays: 305,
      trainerName: 'Yonas Trainer',
    }),
    row('mock-gym-a', {
      id: 'desk-mem-13',
      memberCode: 'SGA-7129',
      fullName: 'Meron Assefa',
      phone: '0911302010',
      email: 'meron.a@example.com',
      gender: 'FEMALE',
      dateOfBirth: '1995-01-12',
      accountStatus: 'DEACTIVATED',
      branchName: 'Kazanchis Branch',
      planName: 'Kazanchis Monthly',
      status: 'CANCELLED',
      startOffsetDays: -50,
      expiryOffsetDays: -20,
    }),
    row('mock-gym-a', {
      id: 'desk-mem-14',
      memberCode: 'SGA-1184',
      fullName: 'Abel Kassahun',
      phone: '0921908070',
      email: 'abel.k@example.com',
      gender: 'MALE',
      dateOfBirth: '1996-07-04',
      branchName: 'Bole Main Branch',
      planName: 'All-Branch Monthly',
      status: 'PENDING',
      startOffsetDays: null,
      expiryOffsetDays: null,
    }),
    // Members belonging strictly to mock-gym-b (must be excluded from mock-gym-a!)
    row('mock-gym-b', {
      id: 'desk-mem-b1',
      memberCode: 'SGB-3102',
      fullName: 'Kebede Alemayehu',
      phone: '0911991100',
      email: 'kebede.b@example.com',
      gender: 'MALE',
      dateOfBirth: '1993-08-18',
      branchName: 'Piassa Branch',
      planName: 'Piassa Monthly',
      status: 'ACTIVE',
      startOffsetDays: -10,
      expiryOffsetDays: 20,
    }),
    row('mock-gym-b', {
      id: 'desk-mem-b2',
      memberCode: 'SGB-4210',
      fullName: 'Martha Solomon',
      phone: '0912880022',
      email: null,
      gender: 'FEMALE',
      dateOfBirth: '1998-03-29',
      accountStatus: 'PENDING_FIRST_LOGIN',
      branchName: 'Piassa Branch',
      planName: 'Piassa Monthly',
      status: 'PENDING',
      startOffsetDays: null,
      expiryOffsetDays: null,
    }),
  ];

  const branchOptions: DeskBranchOption[] = isSecondaryGym
    ? [{ id: 'branch-b-piassa', name: 'Piassa Branch', isActive: true }]
    : [
        { id: 'branch-a-bole', name: 'Bole Main Branch', isActive: true },
        { id: 'branch-a-kazanchis', name: 'Kazanchis Branch', isActive: true },
      ];

  const planOptions: DeskPlanOption[] = isSecondaryGym
    ? [
        {
          id: 'plan-b-piassa-monthly',
          name: 'Piassa Monthly',
          period: 'monthly',
          price: 1600,
          currency: 'ETB',
          validAtAllBranches: false,
          branchIds: ['branch-b-piassa'],
        },
      ]
    : [
        {
          id: 'plan-a-all-monthly',
          name: 'All-Branch Monthly',
          period: 'monthly',
          price: 2400,
          currency: 'ETB',
          validAtAllBranches: true,
          branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
        },
        {
          id: 'plan-a-all-yearly',
          name: 'All-Branch Yearly',
          period: 'yearly',
          price: 24000,
          currency: 'ETB',
          validAtAllBranches: true,
          branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
        },
        {
          id: 'plan-a-bole-monthly',
          name: 'Bole Branch Monthly',
          period: 'monthly',
          price: 1800,
          currency: 'ETB',
          validAtAllBranches: false,
          branchIds: ['branch-a-bole'],
        },
        {
          id: 'plan-a-kazanchis-monthly',
          name: 'Kazanchis Monthly',
          period: 'monthly',
          price: 1700,
          currency: 'ETB',
          validAtAllBranches: false,
          branchIds: ['branch-a-kazanchis'],
        },
      ];

  const trainerOptions: DeskTrainerOption[] = isSecondaryGym
    ? [{ id: 'trainer-b-dawit', name: 'Dawit Coach', branchIds: ['branch-b-piassa'] }]
    : [
        {
          id: 'trainer-a-yonas',
          name: 'Yonas Trainer',
          branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
        },
        { id: 'trainer-a-tigist', name: 'Tigist Coach', branchIds: ['branch-a-kazanchis'] },
      ];

  const registeredForGym = registeredStore.get(gymId) ?? [];
  const combined = [...registeredForGym, ...allRecords].map((member) => {
    const patch = memberPatchStore.get(`${member.gymId}:${member.id}`);
    return patch ? { ...member, ...patch } : member;
  });

  return {
    gym: { id: gymId, name: gymName },
    members: combined,
    branchOptions,
    planOptions,
    trainerOptions,
  };
}
