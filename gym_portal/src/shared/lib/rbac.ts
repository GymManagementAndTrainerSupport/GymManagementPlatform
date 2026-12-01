// Who may enter which area of the app. Mirrors the backend roles.
export type Role = 'OWNER' | 'MANAGER' | 'TRAINER' | 'MEMBER';
export type Area = 'owner' | 'trainer' | 'member';

const areaRoles: Record<Area, readonly Role[]> = {
  owner: ['OWNER', 'MANAGER'],
  trainer: ['TRAINER'],
  member: ['MEMBER'],
};

export function canAccessArea(role: Role, area: Area): boolean {
  return areaRoles[area].includes(role);
}
