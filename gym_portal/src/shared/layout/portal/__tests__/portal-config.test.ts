import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AREAS, canAccessArea, type Role } from '@/shared/lib/rbac';
import { loadPortalConfig } from '../load-portal-config';
import {
  PORTAL_CONFIGS,
  resolvePortalRoute,
  resolvePortalRouteFromConfig,
  resolvePortalRouteFromConfigPathname,
  resolvePortalRouteFromPathname,
} from '../portal-config';

describe('consolidated portal navigation config and RBAC', () => {
  it('defines consolidated sidebar navigation for all six portals with unique slugs', () => {
    expect(AREAS).toEqual(['member', 'owner', 'manager', 'desk', 'trainer', 'admin']);

    const expectedLabels: Record<(typeof AREAS)[number], string[]> = {
      member: [
        'Dashboard',
        'My Membership',
        'My Training',
        'My Progress',
        'Appointments',
        'Messages',
        'AI Assistant',
      ],
      owner: [
        'Dashboard',
        'Business Reports',
        'Platform Subscription',
        'Manager Accounts',
        'Audit Log',
        'Business Assistant',
        'My Profile',
      ],
      manager: [
        'Dashboard',
        'Members',
        'Staff & Trainers',
        'Membership Plans',
        'Branches & Facilities',
        'Appointments',
        'Payments',
        'Gym Website',
        'Reports',
        'Business Assistant',
        'Gym Settings',
      ],
      desk: [
        'Dashboard',
        'Members',
        'Register Member',
        'Check-in',
        'Membership Sales & Payments',
        'Appointments',
        'Follow-ups & Inquiries',
        'Gym Information',
        'My Profile',
      ],
      trainer: [
        'Dashboard',
        'My Members',
        'Training Plans',
        'Diet Plans',
        'Member Progress',
        'Schedule & Appointments',
        'Client Notes & Follow-ups',
        'Messages',
      ],
      admin: [
        'Dashboard',
        'Gyms',
        'Platform Packages',
        'Subscriptions & Payments',
        'Platform Reports',
        'Audit Log',
        'My Profile',
      ],
    };

    for (const area of AREAS) {
      const config = PORTAL_CONFIGS[area];
      expect(config.nav.map((item) => item.label)).toEqual(expectedLabels[area]);

      const slugs = config.nav.map((item) => item.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      if (area === 'member') {
        expect(resolvePortalRoute(area, 'profile')).toBeNull();
      } else {
        expect(resolvePortalRoute(area, 'profile')).toMatchObject({
          label: 'My Profile',
        });
      }
    }
  });

  it('enforces strict one-to-one role-to-portal access control', () => {
    const expected: Record<Role, (typeof AREAS)[number]> = {
      MEMBER: 'member',
      OWNER: 'owner',
      MANAGER: 'manager',
      RECEPTIONIST: 'desk',
      TRAINER: 'trainer',
      PLATFORM_ADMIN: 'admin',
    };

    for (const [role, allowedArea] of Object.entries(expected) as Array<
      [Role, (typeof AREAS)[number]]
    >) {
      for (const area of AREAS) {
        expect(canAccessArea(role, area)).toBe(area === allowedArea);
      }
    }
  });

  it('resolves consolidated tabbed pages, legacy aliases, nested detail paths, and rejects unknown paths', () => {
    const memberTraining = resolvePortalRoute('member', 'training');
    expect(memberTraining).toMatchObject({
      label: 'My Training',
      activeNavSlug: 'training',
      isDashboard: false,
      defaultTab: 'workout-plans',
    });
    expect(memberTraining?.tabs?.map((t) => t.label)).toEqual([
      'Workout Plans',
      'Workout Logs',
      'Diet Plans',
    ]);

    expect(resolvePortalRoute('member', 'workouts/log')).toMatchObject({
      label: 'My Training',
      activeNavSlug: 'training',
      defaultTab: 'workout-logs',
    });
    expect(resolvePortalRoute('owner', 'payments')).toMatchObject({
      label: 'Platform Subscription',
      activeNavSlug: 'subscription',
      defaultTab: 'payments',
    });
    expect(resolvePortalRoute('manager', 'trainer-assignments')).toMatchObject({
      label: 'Staff & Trainers',
      activeNavSlug: 'staff',
      defaultTab: 'assignments',
    });
    expect(resolvePortalRoute('trainer', 'clients/42')).toMatchObject({
      label: 'My Members Details',
      activeNavSlug: 'members',
      isDashboard: false,
    });
    expect(resolvePortalRouteFromPathname('desk', '/en/desk/sales-payments')).toMatchObject({
      label: 'Membership Sales & Payments',
      activeNavSlug: 'sales-payments',
    });
    expect(resolvePortalRoute('admin', 'non-existent-route')).toBeNull();
  });

  it('loads each portal config dynamically without pulling the monolithic config map into shell runtime files', async () => {
    for (const area of AREAS) {
      const loaded = await loadPortalConfig(area);
      expect(loaded).toEqual(PORTAL_CONFIGS[area]);
      expect(resolvePortalRouteFromConfig(loaded, 'dashboard')).toMatchObject({
        slug: 'dashboard',
        isDashboard: true,
      });
      expect(resolvePortalRouteFromConfigPathname(loaded, `/en/${area}/dashboard`)).toMatchObject({
        slug: 'dashboard',
        isDashboard: true,
      });
    }

    const portalRuntimeFiles = [
      'index.ts',
      'coming-soon-page.tsx',
      'portal-layout.tsx',
      'portal-shell-client.tsx',
      'portal-sidebar.tsx',
      'portal-header.tsx',
      'portal-breadcrumbs.tsx',
      'portal-navigation.tsx',
      'portal-tabs.tsx',
    ];

    for (const fileName of portalRuntimeFiles) {
      const source = fs.readFileSync(
        path.join(process.cwd(), 'src/shared/layout/portal', fileName),
        'utf8'
      );
      expect(source).not.toContain('PORTAL_CONFIGS');
    }
  });

  it('keeps public/auth layouts free of portal imports and decouples trainer route pages from the monolithic barrel', () => {
    const preAuthFiles = [
      'src/app/[locale]/(public)/layout.tsx',
      'src/app/[locale]/(auth)/layout.tsx',
      'src/shared/layout/public/public-navbar.tsx',
      'src/features/auth/pages/login-page.tsx',
      'src/features/auth/components/login-form.tsx',
    ];

    for (const relPath of preAuthFiles) {
      const source = fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
      expect(source).not.toContain('@/shared/layout/portal');
      expect(source).not.toContain('@/features/trainers');
    }

    const trainerRoutesRoot = path.join(process.cwd(), 'src/app/[locale]/(app)/trainer');
    const collectPages = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return collectPages(full);
        return entry.name === 'page.tsx' ? [full] : [];
      });

    const trainerPages = [
      ...collectPages(trainerRoutesRoot),
      path.join(process.cwd(), 'src/app/[locale]/@modal/(.)trainer/profile/page.tsx'),
    ];

    for (const pagePath of trainerPages) {
      const source = fs.readFileSync(pagePath, 'utf8');
      expect(source).not.toMatch(/from\s+['"]@\/features\/trainers['"]/);
    }
  });
});
