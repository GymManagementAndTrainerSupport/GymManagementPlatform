import { publicRoutes } from '@/shared/config/routes';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';

export type PublicNavItem = { path: string; label: string };

// Main links of the public website, in display order. Shared by desktop and mobile navigation.
export function getPublicNavItems(t: PublicDictionary['nav']): PublicNavItem[] {
  return [
    { path: publicRoutes.home, label: t.home },
    { path: publicRoutes.gyms, label: t.gyms },
    { path: publicRoutes.trainers, label: t.trainers },
    { path: publicRoutes.pricing, label: t.pricing },
  ];
}
