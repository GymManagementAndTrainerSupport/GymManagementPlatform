import type { Area } from '@/shared/lib/rbac';
import type { PortalIconName } from './portal-icons';

export type PortalTabDef = {
  id: string;
  label: string;
  icon: PortalIconName;
  description: string;
  highlights?: string[];
};

export type PortalNavItem = {
  slug: string;
  label: string;
  icon: PortalIconName;
  description: string;
  tabs?: PortalTabDef[];
  sections?: string[];
};

export type PortalAlias = {
  slug: string;
  label: string;
  icon: PortalIconName;
  description: string;
  activeNavSlug: string;
  tabs?: PortalTabDef[];
  sections?: string[];
  defaultTab?: string;
};

export type PortalConfig = {
  area: Area;
  portalName: string;
  roleLabel: string;
  accentLabel: string;
  nav: PortalNavItem[];
  aliases?: PortalAlias[];
  showNotifications?: boolean;
};

export type ResolvedPortalRoute = {
  slug: string;
  label: string;
  icon: PortalIconName;
  description: string;
  activeNavSlug: string;
  isDashboard: boolean;
  tabs?: PortalTabDef[];
  sections?: string[];
  defaultTab?: string;
};

export const portalTab = (
  id: string,
  label: string,
  icon: PortalIconName,
  description: string,
  highlights?: string[]
): PortalTabDef => ({
  id,
  label,
  icon,
  description,
  highlights,
});

/**
 * Resolves a relative portal slug (e.g. `training`, `workouts/log`, `members/123`)
 * against a single portal's registered navigation items and legacy aliases.
 */
export function resolvePortalRouteFromConfig(
  config: PortalConfig,
  rawSlug: string
): ResolvedPortalRoute | null {
  const normalized = rawSlug.replace(/^\/+|\/+$/g, '') || 'dashboard';

  const exact = config.nav.find((navItem) => navItem.slug === normalized);
  if (exact) {
    return {
      slug: exact.slug,
      label: exact.label,
      icon: exact.icon,
      description: exact.description,
      activeNavSlug: exact.slug,
      isDashboard: exact.slug === 'dashboard',
      tabs: exact.tabs,
      sections: exact.sections,
      defaultTab: exact.tabs?.[0]?.id,
    };
  }

  const alias = config.aliases?.find((entry) => entry.slug === normalized);
  if (alias) {
    const parentNav = config.nav.find((navItem) => navItem.slug === alias.activeNavSlug);
    return {
      slug: alias.slug,
      label: alias.label,
      icon: alias.icon,
      description: alias.description,
      activeNavSlug: alias.activeNavSlug,
      isDashboard: alias.activeNavSlug === 'dashboard' && alias.slug === 'dashboard',
      tabs: alias.tabs ?? parentNav?.tabs,
      sections: alias.sections ?? (alias.tabs || parentNav?.tabs ? undefined : parentNav?.sections),
      defaultTab: alias.defaultTab ?? alias.tabs?.[0]?.id ?? parentNav?.tabs?.[0]?.id,
    };
  }

  // Support nested detail sub-routes under existing nav roots (e.g. members/42, gyms/123)
  const parentMatch = config.nav.find((navItem) => normalized.startsWith(`${navItem.slug}/`));
  if (parentMatch) {
    return {
      slug: normalized,
      label: `${parentMatch.label} Details`,
      icon: parentMatch.icon,
      description: `Detailed view for ${parentMatch.label.toLowerCase()} is being prepared and will be available soon.`,
      activeNavSlug: parentMatch.slug,
      isDashboard: false,
      sections: parentMatch.sections,
    };
  }

  // Support nested detail sub-routes under legacy aliases (e.g. clients/42, workout-plans/7)
  const aliasPrefixMatch = config.aliases?.find((entry) => normalized.startsWith(`${entry.slug}/`));
  if (aliasPrefixMatch) {
    return {
      slug: normalized,
      label: `${aliasPrefixMatch.label} Details`,
      icon: aliasPrefixMatch.icon,
      description: `Detailed view for ${aliasPrefixMatch.label.toLowerCase()} is being prepared and will be available soon.`,
      activeNavSlug: aliasPrefixMatch.activeNavSlug,
      isDashboard: false,
    };
  }

  return null;
}

/**
 * Resolves the active route from a full URL pathname against a single portal's config.
 */
export function resolvePortalRouteFromConfigPathname(
  config: PortalConfig,
  pathname: string
): ResolvedPortalRoute | null {
  const segments = pathname.split('/').filter(Boolean);
  const areaIndex = segments.indexOf(config.area);
  if (areaIndex === -1) return null;
  const relative = segments.slice(areaIndex + 1).join('/');
  return resolvePortalRouteFromConfig(config, relative || 'dashboard');
}
