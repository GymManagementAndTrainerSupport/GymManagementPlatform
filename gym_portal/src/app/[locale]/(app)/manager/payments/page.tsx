import { Suspense } from 'react';
import { ManagerPaymentsContent, ManagerPaymentsSkeleton } from '@/features/manager/payments';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type ManagerPaymentsPageProps = {
  params: Promise<{ locale: string }>;
};

export default function Page({ params }: ManagerPaymentsPageProps) {
  return (
    <Suspense fallback={<ManagerPaymentsSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: ManagerPaymentsPageProps) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return <ManagerPaymentsContent locale={locale} />;
}
