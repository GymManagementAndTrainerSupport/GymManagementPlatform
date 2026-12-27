// ⚠️ DEVELOPMENT MOCK DATA — isolated member profile records kept in memory on globalThis
// for local development while gym_services identity/member fitness profile endpoints are not
// yet implemented. Access only via member-profile.service.ts.
import type { MemberProfileRecord, ProfileMemberContext } from '../types/member-profile.types';

const GLOBAL_KEY = '__gym_portal_member_profile_store__';

type MemberProfileStore = Map<string, MemberProfileRecord>;

type GlobalWithMemberStore = typeof globalThis & {
  [GLOBAL_KEY]?: MemberProfileStore;
};

function seedMemberProfileRecord(
  ctx: ProfileMemberContext,
  referenceDate: Date
): MemberProfileRecord {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const isDemoMember = ctx.memberId === 'demo-user-member';

  return {
    memberId: ctx.memberId,
    memberCode: isDemoMember ? 'SGA-4821' : 'SGA-1001',
    gymId,
    gymName: ctx.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A'),
    branchName: gymId === 'mock-gym-b' ? 'Piassa Branch' : 'Bole Main Branch',
    avatarUrl: ctx.sessionAvatarUrl ?? null,
    personal: {
      fullName: ctx.sessionFullName ?? (isDemoMember ? 'Mekdes Member' : 'Gym Member'),
      email: isDemoMember ? 'member@gmail.com' : 'member@sample.example',
      phone: isDemoMember ? '0911000206' : '0911000109',
      dateOfBirth: isDemoMember ? '1998-05-14' : null,
      gender: isDemoMember ? 'FEMALE' : 'NOT_SPECIFIED',
      address: isDemoMember ? 'Bole Sub-City, Woreda 03, Addis Ababa' : null,
    },
    fitness: {
      fitnessGoal: isDemoMember
        ? 'Lower-body strength, hip stability & waist reduction'
        : 'Build consistency & overall strength',
      experienceLevel: 'INTERMEDIATE',
      availableDaysPerWeek: 4,
      foodPreferences: isDemoMember ? ['High protein', 'Fasting-friendly', 'Low sugar'] : [],
      healthAndInjuryNotes: isDemoMember
        ? 'Mild left-knee discomfort noted during deep squat warmup'
        : '',
      trainerConstraints: isDemoMember ? 'Max 35 min lower-body volume per session' : null,
      assignedTrainerName: isDemoMember ? 'Yonas Trainer' : null,
    },
    updatedAt: referenceDate.toISOString(),
  };
}

export function getOrSeedMockMemberProfile(
  ctx: ProfileMemberContext,
  referenceDate: Date = new Date()
): MemberProfileRecord {
  const g = globalThis as GlobalWithMemberStore;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = new Map();
  }
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const key = `${ctx.memberId}::${gymId}`;
  let record = g[GLOBAL_KEY].get(key);
  if (!record) {
    record = seedMemberProfileRecord(ctx, referenceDate);
    g[GLOBAL_KEY].set(key, record);
  }
  return record;
}

export function resetMockMemberProfileStoreForTests() {
  const g = globalThis as GlobalWithMemberStore;
  g[GLOBAL_KEY]?.clear();
}
