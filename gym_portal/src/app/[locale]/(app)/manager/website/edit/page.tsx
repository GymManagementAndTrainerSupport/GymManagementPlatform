import { Suspense } from 'react';
import {
  ManagerWebsiteEditorContent,
  ManagerWebsiteEditorSkeleton,
} from '@/features/manager/website';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerWebsiteEditPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ template?: string; step?: string }>;
};

export default function Page({ params, searchParams }: ManagerWebsiteEditPageProps) {
  return (
    <Suspense fallback={<ManagerWebsiteEditorSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: ManagerWebsiteEditPageProps) {
  const { locale: raw } = await params;
  const { template, step } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <ManagerWebsiteEditorContent locale={locale} initialTemplate={template} initialStep={step} />
  );
}
