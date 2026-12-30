import { Suspense } from 'react';
import { ManagerSettingsContent, ManagerSettingsSkeleton } from '@/features/manager/settings';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerGymSettingsPageProps = {
  params: Promise<{ locale: string }>;
};

export default function Page({ params }: ManagerGymSettingsPageProps) {
  return (
    <Suspense fallback={<ManagerSettingsSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: ManagerGymSettingsPageProps) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerSettingsContent locale={locale} />;
}
