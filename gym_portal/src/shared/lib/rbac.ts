// Who may enter which area of the app. Mirrors the backend roles. A navigation aid only: the
// backend authorizes every request. Platform admins and receptionists have no area yet (the
// Admin and Desk portals don't exist), so they can't enter any of these.
export type Role = 'PLATFORM_ADMIN' | 'OWNER' | 'MANAGER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER';
export type Area = 'owner' | 'trainer' | 'member';

const areaRoles: Record<Area, readonly Role[]> = {
  owner: ['OWNER', 'MANAGER'],
  trainer: ['TRAINER'],
  member: ['MEMBER'],
};

export const AREAS = Object.keys(areaRoles) as Area[];
export const isArea = (value: string): value is Area => (AREAS as string[]).includes(value);

export function canAccessArea(role: Role, area: Area): boolean {
  return areaRoles[area].includes(role);
}
