import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { buttonClassName } from '@/shared/ui/button';
import { checkResetToken } from '../api/auth-api';
import { AuthFeedback, AuthHeading } from '../components/auth-parts';
import { ResetLinkProblem } from '../components/reset-link-problem';
import { ResetPasswordForm } from '../components/reset-password-form';
import { authPath } from '../lib/navigation';
import type { ResetTokenState } from '../types';
import { BackToLogin } from './forgot-password-page';
import { FormSkeleton, localeOf, param, type AuthPageProps } from './page-props';

/**
 * The page the emailed reset link opens: `?token=…` from the backend. The token is checked with
 * the backend before the form shows; a token in the URL proves nothing by itself.
 */
export function ResetPasswordPage(props: AuthPageProps) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ResetContent {...props} />
    </Suspense>
  );
}

async function ResetContent({ params, searchParams }: AuthPageProps) {
  // Per request: it depends on the session, the URL and the backend's answer.
  await connection();
  const locale = localeOf((await params).locale);
  const query = await searchParams;
  const t = (await getDictionary(locale)).auth;
  const forgotHref = authPath(locale, 'forgotPassword');
  const login = authPath(locale, 'login');

  // Reached only by the reset action, after the backend confirmed the new password.
  if (param(query, 'done') === '1') {
    return (
      <>
        <AuthHeading title={t.reset.doneTitle} />
        <AuthFeedback tone="success">{t.reset.done}</AuthFeedback>
        <Link href={login} className={buttonClassName({ size: 'lg', className: 'w-full' })}>
          {t.backToLogin}
        </Link>
      </>
    );
  }

  const token = param(query, 'token');
  let state: ResetTokenState | 'error' = 'invalid';
  if (token && token.length <= 512) {
    try {
      state = await checkResetToken(token);
    } catch {
      state = 'error';
    }
  }

  return (
    <>
      <AuthHeading title={t.reset.title} intro={state === 'valid' ? t.reset.intro : undefined} />
      {state === 'valid' && token ? (
        <ResetPasswordForm t={t} locale={locale} token={token} forgotHref={forgotHref} />
      ) : state === 'error' ? (
        <>
          <AuthFeedback tone="error" title={t.reset.checkErrorTitle}>
            {t.reset.checkError}
          </AuthFeedback>
          {/* Same page again: checks the link once more. */}
          <a
            href={`${authPath(locale, 'resetPassword')}?token=${encodeURIComponent(token ?? '')}`}
            className={buttonClassName({ variant: 'outline', size: 'lg', className: 'w-full' })}
          >
            {t.continue.retry}
          </a>
        </>
      ) : (
        <ResetLinkProblem
          t={t}
          state={state === 'valid' ? 'invalid' : state}
          forgotHref={forgotHref}
        />
      )}
      <BackToLogin href={login} label={t.backToLogin} />
    </>
  );
}
