import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { getGymSite } from '@/features/gym-site';
import { siteOrigin } from '@/features/gym-site/lib/host';
import { publicRoutes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { AuthFeedback, AuthHeading } from '../components/auth-parts';
import { LoginForm } from '../components/login-form';
import { authPath, gymHint, isPortalPath } from '../lib/navigation';
import { FormSkeleton, localeOf, param, type AuthPageProps } from './page-props';

/** Sign in with email or phone and password (FR-ACC-01). */
export function LoginPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <LoginContent {...props} />
    </Suspense>
  );
}

async function LoginContent({ params, searchParams }: AuthPageProps) {
  // Per request: it depends on the session, the URL and the backend's answer.
  await connection();
  const locale = localeOf((await params).locale);
  const query = await searchParams;
  const t = (await getDictionary(locale)).auth;
  const next = isPortalPath(param(query, 'next')) ? param(query, 'next') : null;
  // Arriving from a gym's website: keep that gym in view (and first when choosing a gym).
  const hint = gymHint(param(query, 'gym'));
  const gymSite = hint ? await getGymSite(hint).catch(() => null) : null;
  const gym = gymSite ? hint : null;
  const reason = param(query, 'reason');
  const demoAccounts = isMockDataEnabled()
    ? (await import('../api/mock/demo-accounts')).DEMO_ACCOUNT_HINTS
    : undefined;
  const link =
    'text-brand-400 focus-visible:outline-brand-400 font-semibold hover:underline focus-visible:outline-2';

  return (
    <>
      <AuthHeading title={t.login.title} intro={t.login.intro} />
      {reason === 'expired' && <AuthFeedback tone="info">{t.reasons.expired}</AuthFeedback>}
      {reason === 'signedOut' && <AuthFeedback tone="success">{t.reasons.signedOut}</AuthFeedback>}
      {reason === 'deactivated' && <AuthFeedback tone="error">{t.errors.deactivated}</AuthFeedback>}
      {gymSite && (
        <p className="mb-6 border-l-4 border-white/20 pl-4 text-sm text-white/75">
          {t.login.fromGym.replace('{gym}', gymSite.gym.name)}{' '}
          <a href={siteOrigin(gymSite.gym.subdomain)} className={link}>
            {t.brand.backToGym.replace('{gym}', gymSite.gym.name)}
          </a>
        </p>
      )}
      <LoginForm
        locale={locale}
        t={t}
        next={next}
        gym={gym}
        forgotHref={authPath(locale, 'forgotPassword')}
        demoAccounts={demoAccounts}
      />
      <p className="mt-8 border-t border-white/10 pt-6 text-sm text-white/60">
        {t.login.newHere}{' '}
        <Link href={localizedPath(locale, publicRoutes.gyms)} className={link}>
          {t.login.findGym}
        </Link>{' '}
        ·{' '}
        <Link href={localizedPath(locale, publicRoutes.registerGym)} className={link}>
          {t.login.registerGym}
        </Link>
      </p>
    </>
  );
}
