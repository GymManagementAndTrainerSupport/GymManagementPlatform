import { redirect } from 'next/navigation';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  redirect(`/${locale}/manager/dashboard`);
}
