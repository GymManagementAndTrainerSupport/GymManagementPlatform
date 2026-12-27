// ⚠️ DEVELOPMENT MOCK DATA — body measurement records aligned with SRS FR-PRG-01/02
// and coherent with member-dashboard.mock.ts (`latestWeightKg: 64.2`, `-1.3 kg` over 30 days).
// Persisted in memory per running server process; never imported directly by UI components.
import type { MemberBodyMeasurementRecord } from '../types/member-progress.types';

function daysAgo(now: Date, daysBack: number): string {
  const copy = new Date(now);
  copy.setUTCHours(9, 30, 0, 0);
  copy.setUTCDate(copy.getUTCDate() - daysBack);
  return copy.toISOString();
}

const measurementStore = new Map<string, MemberBodyMeasurementRecord[]>();

function seedMemberMeasurements(
  memberId: string,
  memberName: string,
  gymId: string,
  referenceDate: Date
): MemberBodyMeasurementRecord[] {
  const mk = (
    id: string,
    daysBack: number,
    recordedByRole: 'TRAINER' | 'MEMBER',
    recordedByName: string,
    fields: Pick<
      MemberBodyMeasurementRecord,
      | 'weightKg'
      | 'heightCm'
      | 'bodyFatPercent'
      | 'chestCm'
      | 'waistCm'
      | 'hipsCm'
      | 'armCm'
      | 'thighCm'
      | 'notes'
    >,
    ownerMember = memberId,
    ownerGym = gymId
  ): MemberBodyMeasurementRecord => ({
    id,
    memberId: ownerMember,
    gymId: ownerGym,
    recordedAt: daysAgo(referenceDate, daysBack),
    recordedByRole,
    recordedByName,
    ...fields,
  });

  return [
    mk('mmeas-6', 2, 'TRAINER', 'Yonas Trainer', {
      weightKg: 64.2,
      heightCm: 165,
      bodyFatPercent: 22.8,
      chestCm: 91.5,
      waistCm: 72.0,
      hipsCm: 96.5,
      armCm: 29.4,
      thighCm: null,
      notes: 'Consistent strength phase check-in; waist dropped 0.8 cm.',
    }),
    mk('mmeas-5', 15, 'MEMBER', memberName, {
      weightKg: 64.9,
      heightCm: 165,
      bodyFatPercent: 23.2,
      chestCm: 91.5,
      waistCm: 72.8,
      hipsCm: null,
      armCm: 29.2,
      thighCm: null,
      notes: 'Morning weigh-in before training.',
    }),
    mk('mmeas-4', 28, 'TRAINER', 'Yonas Trainer', {
      weightKg: 65.5,
      heightCm: 165,
      bodyFatPercent: 23.9,
      chestCm: 91.0,
      waistCm: 74.0,
      hipsCm: 97.5,
      armCm: 29.0,
      thighCm: null,
      notes: 'End-of-month assessment.',
    }),
    mk('mmeas-3', 52, 'TRAINER', 'Yonas Trainer', {
      weightKg: 66.3,
      heightCm: 165,
      bodyFatPercent: 24.5,
      chestCm: 91.0,
      waistCm: 74.8,
      hipsCm: null,
      armCm: 28.8,
      thighCm: null,
      notes: null,
    }),
    mk('mmeas-2', 78, 'MEMBER', memberName, {
      weightKg: 66.9,
      heightCm: 165,
      bodyFatPercent: 25.0,
      chestCm: 90.8,
      waistCm: 75.5,
      hipsCm: null,
      armCm: null,
      thighCm: null,
      notes: null,
    }),
    mk('mmeas-1', 108, 'TRAINER', 'Yonas Trainer', {
      weightKg: 67.4,
      heightCm: 165,
      bodyFatPercent: 25.4,
      chestCm: 90.5,
      waistCm: 76.0,
      hipsCm: 98.5,
      armCm: 28.5,
      thighCm: 55.2, // Intentionally recorded once so selecting "Thigh" demonstrates <2 record state.
      notes: 'Onboarding baseline measurement.',
    }),
    // Out-of-scope record belonging to another member to test strict isolation.
    mk(
      'mmeas-other',
      3,
      'TRAINER',
      'Yonas Trainer',
      {
        weightKg: 82.0,
        heightCm: 178,
        bodyFatPercent: 18.0,
        chestCm: 102.0,
        waistCm: 84.0,
        hipsCm: null,
        armCm: null,
        thighCm: null,
        notes: 'Should never appear for active member.',
      },
      'other-member-901',
      gymId
    ),
  ];
}

export function getMockMeasurementsForMember(
  options: {
    memberId?: string;
    memberName?: string;
    gymId?: string;
    referenceDate?: Date;
  } = {}
): MemberBodyMeasurementRecord[] {
  const memberId = options.memberId ?? 'demo-user-member';
  const memberName = options.memberName ?? 'Mekdes Member';
  const gymId = options.gymId ?? 'mock-gym-a';
  const key = `${memberId}:${gymId}`;

  let store = measurementStore.get(key);
  if (!store) {
    store = seedMemberMeasurements(
      memberId,
      memberName,
      gymId,
      options.referenceDate ?? new Date()
    );
    measurementStore.set(key, store);
  }
  return store;
}

export function appendMockMemberMeasurement(
  memberId: string,
  gymId: string,
  record: MemberBodyMeasurementRecord
): void {
  const key = `${memberId}:${gymId}`;
  const current = measurementStore.get(key) ?? [];
  measurementStore.set(key, [record, ...current]);
}

export function resetMockMemberProgressStore(): void {
  measurementStore.clear();
}
