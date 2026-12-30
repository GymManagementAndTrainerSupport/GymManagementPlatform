// ⚠️ DEVELOPMENT MOCK DATA — isolated receptionist profile records kept in memory on globalThis
// for local development while gym_services identity endpoints are not yet connected.
// Access only via desk-profile.service.ts.
import type { DeskProfileRecord, ProfileDeskContext } from '../types/desk-profile.types';

const GLOBAL_KEY = '__gym_portal_desk_profile_store__';

type DeskProfileStore = Map<string, DeskProfileRecord>;

type GlobalWithDeskStore = typeof globalThis & {
  [GLOBAL_KEY]?: DeskProfileStore;
};

function seedDeskProfileRecord(ctx: ProfileDeskContext, referenceDate: Date): DeskProfileRecord {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const isSecondary = gymId === 'mock-gym-b';
  const isDemoDesk = ctx.receptionistId === 'demo-user-receptionist';

  return {
    receptionistId: ctx.receptionistId,
    gymId,
    gymName: ctx.gymName ?? (isSecondary ? 'Sample Gym B' : 'Sample Gym A'),
    branchId: ctx.branchId ?? (isSecondary ? 'branch-b-piassa' : 'branch-a-bole'),
    branchName: ctx.branchName ?? (isSecondary ? 'Piassa Branch' : 'Bole Main Branch'),
    roleLabel: 'Receptionist',
    accountStatus: 'Active',
    permissionsSummary:
      'Front-desk check-in, member registration, sales, bookings, inquiries & lockers',
    avatarUrl: ctx.sessionAvatarUrl ?? null,
    personal: {
      fullName: ctx.sessionFullName ?? (isDemoDesk ? 'Hana Receptionist' : 'Front Desk Staff'),
      email: isDemoDesk ? 'receptionist@gmail.com' : 'desk@sample.example',
      phone: isDemoDesk ? '0911000204' : '0911000104',
    },
    updatedAt: referenceDate.toISOString(),
  };
}

export function getOrSeedMockDeskProfile(
  ctx: ProfileDeskContext,
  referenceDate: Date = new Date()
): DeskProfileRecord {
  const g = globalThis as GlobalWithDeskStore;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = new Map();
  }
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const key = `${ctx.receptionistId}::${gymId}`;
  let record = g[GLOBAL_KEY].get(key);
  if (!record) {
    record = seedDeskProfileRecord(ctx, referenceDate);
    g[GLOBAL_KEY].set(key, record);
  }
  return record;
}

export function resetMockDeskProfileStoreForTests() {
  const g = globalThis as GlobalWithDeskStore;
  g[GLOBAL_KEY]?.clear();
}
