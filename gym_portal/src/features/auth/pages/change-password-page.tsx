import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { getAccount } from '../api/auth-api';
import { AuthHeading } from '../components/auth-parts';
import { ChangePasswordForm } from '../components/change-password-form';
import { authPath, gymHint, isPortalPath } from '../lib/navigation';
import { readSession } from '../lib/session';
import { FormSkeleton, localeOf, param, type AuthPageProps } from './page-props';
import { SignOutLink } from './continue-page';

/**
 * First login with a temporary password (FR-ACC-06). Only reachable while the backend says the
 * password must change; the portals stay closed until then (the backend refuses a gym context).
 */
export function ChangePasswordPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ChangeContent {...props} />
    </Suspense>
  );
}

async function ChangeContent({ params, searchParams }: AuthPageProps) {
  // Per request: it depends on the session, the URL and the backend's answer.
  await connection();
  const locale = localeOf((await params).locale);
  const query = await searchParams;
  const t = (await getDictionary(locale)).auth;
  const next = isPortalPath(param(query, 'next')) ? param(query, 'next') : null;
  const gym = gymHint(param(query, 'gym'));

  const { accessToken } = await readSession();
  if (!accessToken) redirect(authPath(locale, 'login'));
  const account = await getAccount(accessToken).catch(() => undefined);
  if (account === null) redirect(authPath(locale, 'endSession', { reason: 'expired' }));
  if (account && !account.mustChangePassword) redirect(authPath(locale, 'continue', { next, gym }));

  return (
    <>
      <AuthHeading title={t.changePassword.title} intro={t.changePassword.intro} />
      <ChangePasswordForm t={t} locale={locale} next={next} gym={gym} />
      <SignOutLink locale={locale} label={t.signOut} />
    </>
  );
}
