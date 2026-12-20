import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { canAccessArea, type Area } from '@/shared/lib/rbac';
import { getAccount } from '../api/auth-api';
import type { Relationship, Role } from '../types';
import { authPath, portalHome } from './navigation';
import { readSession } from './session';

export type PortalSession = {
  user: { id: string; fullName: string; avatarUrl: string | null };
  role: Role;
  gym: Relationship['gym'];
};

/**
 * Server-side portal guard (`RoleProtectedRoute` equivalent for App Router layouts).
 * Ensures an authenticated session exists and its active role matches the requested portal area.
 * Redirects unauthenticated users to login and unauthorized users to their own portal dashboard.
 * Memoized per request with `React.cache` so sidebar and header slots share one lookup.
 */
export const requirePortalSession = cache(async function requirePortalSession(
  locale: Locale,
  area: Area
): Promise<PortalSession> {
  const { accessToken, context } = await readSession();
  if (!accessToken) {
    redirect(authPath(locale, 'login', { next: `/${locale}/${area}/dashboard` }));
  }

  if (!context) {
    redirect(authPath(locale, 'continue', { next: `/${locale}/${area}/dashboard` }));
  }

  if (!canAccessArea(context.role, area)) {
    const home = portalHome(locale, context.role);
    redirect(home ?? authPath(locale, 'continue'));
  }

  const account = await getAccount(accessToken).catch(() => null);
  if (!account) {
    redirect(authPath(locale, 'endSession', { reason: 'expired' }));
  }

  if (account.mustChangePassword) {
    redirect(authPath(locale, 'changePassword'));
  }

  const activeRelationship = account.relationships.find(
    (rel) => rel.id === context.relationshipId && rel.role === context.role
  );

  if (!activeRelationship) {
    redirect(authPath(locale, 'continue'));
  }

  return {
    user: {
      id: account.user.id,
      fullName: account.user.fullName,
      avatarUrl: account.user.avatarUrl ?? null,
    },
    role: activeRelationship.role,
    gym: activeRelationship.gym,
  };
});
