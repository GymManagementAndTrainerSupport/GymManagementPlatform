import type { Area } from '@/shared/lib/rbac';
import { adminPortalConfig } from './configs/admin.config';
import { deskPortalConfig } from './configs/desk.config';
import { managerPortalConfig } from './configs/manager.config';
import { memberPortalConfig } from './configs/member.config';
import { ownerPortalConfig } from './configs/owner.config';
import { trainerPortalConfig } from './configs/trainer.config';
import {
  resolvePortalRouteFromConfig,
  resolvePortalRouteFromConfigPathname,
  type PortalConfig,
  type ResolvedPortalRoute,
} from './portal-config-shared';

export type {
  PortalAlias,
  PortalConfig,
  PortalNavItem,
  PortalTabDef,
  ResolvedPortalRoute,
} from './portal-config-shared';
export {
  resolvePortalRouteFromConfig,
  resolvePortalRouteFromConfigPathname,
} from './portal-config-shared';

export const PORTAL_CONFIGS: Record<Area, PortalConfig> = {
  member: memberPortalConfig,
  owner: ownerPortalConfig,
  manager: managerPortalConfig,
  desk: deskPortalConfig,
  trainer: trainerPortalConfig,
  admin: adminPortalConfig,
};

/**
 * Resolves a relative portal slug (e.g. `training`, `workouts/log`, `members/123`)
 * against the portal's registered consolidated navigation items and legacy aliases.
 */
export function resolvePortalRoute(area: Area, rawSlug: string): ResolvedPortalRoute | null {
  return resolvePortalRouteFromConfig(PORTAL_CONFIGS[area], rawSlug);
}

/**
 * Resolves the active route from a full URL pathname (e.g. `/en/member/training`).
 */
export function resolvePortalRouteFromPathname(
  area: Area,
  pathname: string
): ResolvedPortalRoute | null {
  return resolvePortalRouteFromConfigPathname(PORTAL_CONFIGS[area], pathname);
}
