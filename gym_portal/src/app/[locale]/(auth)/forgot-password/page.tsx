import type { Metadata } from 'next';
import { ForgotPasswordPage } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/forgot-password'>): Promise<Metadata> {
  const { locale } = await params;
  const t = (await getDictionary(isLocale(locale) ? locale : defaultLocale)).auth;
  return { title: t.meta.forgot };
}

export default function Page({ params }: PageProps<'/[locale]/forgot-password'>) {
  return <ForgotPasswordPage params={params} />;
}
