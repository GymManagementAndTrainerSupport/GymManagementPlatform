import Link from 'next/link';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { AuthHeading } from '../components/auth-parts';
import { ForgotPasswordForm } from '../components/forgot-password-form';
import { authPath } from '../lib/navigation';
import { localeOf, type AuthPageProps } from './page-props';

/** Request a password reset link by email (FR-ACC-04). */
export async function ForgotPasswordPage({ params }: Pick<AuthPageProps, 'params'>) {
  const locale = localeOf((await params).locale);
  const t = (await getDictionary(locale)).auth;
  return (
    <>
      <AuthHeading title={t.forgot.title} intro={t.forgot.intro} />
      <ForgotPasswordForm t={t} />
      <BackToLogin href={authPath(locale, 'login')} label={t.backToLogin} />
    </>
  );
}

export function BackToLogin({ href, label }: { href: string; label: string }) {
  return (
    <p className="mt-8 border-t border-white/10 pt-6">
      <Link
        href={href}
        className="focus-visible:outline-brand-400 inline-flex min-h-11 items-center text-sm font-semibold text-white/75 hover:text-white focus-visible:outline-2"
      >
        ← {label}
      </Link>
    </p>
  );
}
