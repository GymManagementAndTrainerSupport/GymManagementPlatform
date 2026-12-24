import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { getAccount } from '../api/auth-api';
import { AuthFeedback, AuthHeading } from '../components/auth-parts';
import { RelationshipSelector } from '../components/relationship-selector';
import { SignOutButton } from '../components/sign-out-button';
import { authPath, gymHint, isPortalPath, portalHome, safeNext } from '../lib/navigation';
import { readSession } from '../lib/session';
import { FormSkeleton, localeOf, param, type AuthPageProps } from './page-props';

/**
 * After signing in (and whenever a portal needs a gym and role): a temporary password must be
 * replaced first; one chosen relationship goes straight to its portal; several are offered to
 * choose from (FR-ACC-14); none, or a role without a portal, is said plainly instead of
 * sending the person somewhere unrelated.
 */
export function ContinuePage(props: AuthPageProps) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ContinueContent {...props} />
    </Suspense>
  );
}

async function ContinueContent({ params, searchParams }: AuthPageProps) {
  // Per request: it depends on the session, the URL and the backend's answer.
  await connection();
  const locale = localeOf((await params).locale);
  const query = await searchParams;
  const t = (await getDictionary(locale)).auth;
  const next = isPortalPath(param(query, 'next')) ? param(query, 'next') : null;
  const gym = gymHint(param(query, 'gym'));
  const error = param(query, 'error');

  const { accessToken, context } = await readSession();
  if (!accessToken) redirect(authPath(locale, 'login', { next, gym }));

  let account;
  try {
    account = await getAccount(accessToken);
  } catch {
    return (
      <>
        <AuthHeading title={t.continue.title} />
        <AuthFeedback tone="error">{t.continue.error}</AuthFeedback>
        <a
          href={authPath(locale, 'continue', { next, gym })}
          className="text-brand-400 font-semibold hover:underline"
        >
          {t.continue.retry}
        </a>
        <SignOutLink locale={locale} label={t.signOut} />
      </>
    );
  }
  if (!account) redirect(authPath(locale, 'endSession', { reason: 'expired', next }));
  if (account.mustChangePassword) redirect(authPath(locale, 'changePassword', { next, gym }));

  const current = context
    ? account.relationships.find((r) => r.id === context.relationshipId && r.role === context.role)
    : undefined;
  if (current) {
    const home = portalHome(locale, current.role);
    if (home) redirect(safeNext(next, current.role) ?? home);
  }

  const others = account.relationships.filter((r) => r.id !== current?.id);
  return (
    <>
      {current ? (
        <>
          <AuthHeading title={t.continue.noPortalTitle} />
          <AuthFeedback tone="info">
            {t.continue.noPortalBody.replace('{role}', t.continue.roles[current.role])}
          </AuthFeedback>
          {others.length > 0 && (
            <h2 className="font-heading mb-4 text-2xl font-semibold uppercase">
              {t.continue.chooseAnother}
            </h2>
          )}
        </>
      ) : account.relationships.length === 0 ? (
        <>
          <AuthHeading title={t.continue.noneTitle} />
          <AuthFeedback tone="info">{t.continue.noneBody}</AuthFeedback>
        </>
      ) : (
        <AuthHeading title={t.continue.title} intro={t.continue.intro} />
      )}
      {error === 'unavailable' && (
        <AuthFeedback tone="error">{t.continue.unavailableRelationship}</AuthFeedback>
      )}
      {error === 'error' && <AuthFeedback tone="error">{t.continue.error}</AuthFeedback>}
      {others.length > 0 && (
        <RelationshipSelector t={t} locale={locale} relationships={others} next={next} gym={gym} />
      )}
      <SignOutLink locale={locale} label={t.signOut} />
    </>
  );
}

export function SignOutLink({ locale, label }: { locale: Locale; label: string }) {
  return (
    <div className="mt-8 border-t border-white/10 pt-6">
      <SignOutButton
        locale={locale}
        label={label}
        className="focus-visible:outline-brand-400 inline-flex min-h-11 items-center text-sm font-semibold text-white/75 hover:text-white focus-visible:outline-2"
      />
    </div>
  );
}
