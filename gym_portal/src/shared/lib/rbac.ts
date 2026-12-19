// Who may enter which area of the app. Mirrors the backend roles. A navigation aid only: the
// backend authorizes every request.
export type Role = 'PLATFORM_ADMIN' | 'OWNER' | 'MANAGER' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER';
export type Area = 'member' | 'owner' | 'manager' | 'desk' | 'trainer' | 'admin';

const areaRoles: Record<Area, readonly Role[]> = {
  member: ['MEMBER'],
  owner: ['OWNER'],
  manager: ['MANAGER'],
  desk: ['RECEPTIONIST'],
  trainer: ['TRAINER'],
  admin: ['PLATFORM_ADMIN'],
};

export const AREAS = Object.keys(areaRoles) as Area[];
export const isArea = (value: string): value is Area => (AREAS as string[]).includes(value);

export function canAccessArea(role: Role, area: Area): boolean {
  return areaRoles[area].includes(role);
}
