import { Suspense } from 'react';
import { ManagerAssistantContent, ManagerAssistantSkeleton } from '@/features/manager/assistant';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerAssistantPageProps = {
  params: Promise<{ locale: string }>;
};

export default function Page({ params }: ManagerAssistantPageProps) {
  return (
    <Suspense fallback={<ManagerAssistantSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: ManagerAssistantPageProps) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerAssistantContent locale={locale} />;
}
