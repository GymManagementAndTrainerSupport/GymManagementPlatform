import type { Area } from '@/shared/lib/rbac';
import type { PortalConfig } from './portal-config-shared';

/**
 * Dynamically loads the navigation & route metadata for a single portal role.
 * Keeping per-area dynamic imports ensures signing into one portal never loads
 * config bundles belonging to the other five portals.
 */
export async function loadPortalConfig(area: Area): Promise<PortalConfig> {
  switch (area) {
    case 'member':
      return (await import('./configs/member.config')).memberPortalConfig;
    case 'owner':
      return (await import('./configs/owner.config')).ownerPortalConfig;
    case 'manager':
      return (await import('./configs/manager.config')).managerPortalConfig;
    case 'desk':
      return (await import('./configs/desk.config')).deskPortalConfig;
    case 'trainer':
      return (await import('./configs/trainer.config')).trainerPortalConfig;
    case 'admin':
      return (await import('./configs/admin.config')).adminPortalConfig;
  }
}
