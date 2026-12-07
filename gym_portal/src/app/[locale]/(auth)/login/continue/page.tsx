import type { Metadata } from 'next';
import { ContinuePage } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/login/continue'>): Promise<Metadata> {
  const { locale } = await params;
  const t = (await getDictionary(isLocale(locale) ? locale : defaultLocale)).auth;
  return { title: t.meta.continue, robots: { index: false, follow: false } };
}

export default function Page(props: PageProps<'/[locale]/login/continue'>) {
  return <ContinuePage {...props} />;
}
