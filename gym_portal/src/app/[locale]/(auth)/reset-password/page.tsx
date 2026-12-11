import type { Metadata } from 'next';
import { ResetPasswordPage } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/reset-password'>): Promise<Metadata> {
  const { locale } = await params;
  const t = (await getDictionary(isLocale(locale) ? locale : defaultLocale)).auth;
  return {
    title: t.meta.reset,
    robots: { index: false, follow: false },
    // The reset token is in this page's URL: never send it to other sites as a referrer.
    referrer: 'no-referrer',
  };
}

export default function Page(props: PageProps<'/[locale]/reset-password'>) {
  return <ResetPasswordPage {...props} />;
}
