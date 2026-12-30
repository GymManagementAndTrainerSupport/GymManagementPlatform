import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ManagerWebsiteSkeleton, ManagerWebsiteTemplatesContent } from '@/features/manager/website';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

const TAB_TO_STEP: Record<string, string> = {
  'public-profile': 'info',
  branding: 'branding',
  policies: 'policies-faqs',
  faqs: 'policies-faqs',
};

type ManagerWebsitePageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export default function Page({ params, searchParams }: ManagerWebsitePageProps) {
  return (
    <Suspense fallback={<ManagerWebsiteSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: ManagerWebsitePageProps) {
  const { locale: raw } = await params;
  const { tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  const step = tab ? TAB_TO_STEP[tab] : undefined;
  if (step) {
    redirect(`/${locale}/manager/website/edit?step=${encodeURIComponent(step)}`);
  }

  return <ManagerWebsiteTemplatesContent locale={locale} />;
}
