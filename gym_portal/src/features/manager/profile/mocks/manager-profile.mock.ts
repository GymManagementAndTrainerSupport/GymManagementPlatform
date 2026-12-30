// Development mock data for Manager Profile kept in memory on globalThis while
// backend identity/staff profile endpoints are not yet connected.
// Access only via manager-profile.service.ts.
import type { ManagerProfileRecord, ProfileManagerContext } from '../types/manager-profile.types';

const GLOBAL_KEY = '__gym_portal_manager_profile_store__';

type ManagerProfileStore = Map<string, ManagerProfileRecord>;

type GlobalWithManagerStore = typeof globalThis & {
  [GLOBAL_KEY]?: ManagerProfileStore;
};

function seedManagerProfileRecord(
  ctx: ProfileManagerContext,
  referenceDate: Date
): ManagerProfileRecord {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const isSecondary = gymId === 'mock-gym-b';
  const isDemoManager = ctx.managerId === 'demo-user-manager';

  return {
    managerId: ctx.managerId,
    gymId,
    gymName: ctx.gymName ?? (isSecondary ? 'Sample Gym B' : 'Sample Gym A'),
    roleLabel: 'Manager',
    accountStatus: 'Active',
    permissionsSummary:
      'Gym operations, staff & trainers, membership plans, branches, payments, website, reports & settings',
    avatarUrl: ctx.sessionAvatarUrl ?? null,
    personal: {
      fullName: ctx.sessionFullName ?? (isDemoManager ? 'Sara Manager' : 'Gym Manager'),
      email: isDemoManager ? 'manager@gmail.com' : 'manager@sample.example',
      phone: isDemoManager ? '0911000203' : '0911000102',
      gender: isDemoManager ? 'FEMALE' : 'NOT_SPECIFIED',
      dateOfBirth: isDemoManager ? '1992-05-14' : null,
    },
    updatedAt: referenceDate.toISOString(),
  };
}

export function getOrSeedMockManagerProfile(
  ctx: ProfileManagerContext,
  referenceDate: Date = new Date()
): ManagerProfileRecord {
  const g = globalThis as GlobalWithManagerStore;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = new Map();
  }
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const key = `${ctx.managerId}::${gymId}`;
  let record = g[GLOBAL_KEY].get(key);
  if (!record) {
    record = seedManagerProfileRecord(ctx, referenceDate);
    g[GLOBAL_KEY].set(key, record);
  }
  return record;
}

export function resetMockManagerProfileStoreForTests() {
  const g = globalThis as GlobalWithManagerStore;
  g[GLOBAL_KEY]?.clear();
}
