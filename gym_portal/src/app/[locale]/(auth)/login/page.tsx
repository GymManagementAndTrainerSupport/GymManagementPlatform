import type { Metadata } from 'next';
import { LoginPage } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/login'>): Promise<Metadata> {
  const { locale } = await params;
  const t = (await getDictionary(isLocale(locale) ? locale : defaultLocale)).auth;
  return { title: t.meta.login };
}

export default function Page(props: PageProps<'/[locale]/login'>) {
  return <LoginPage {...props} />;
}
