import { PortalLayout } from '@/shared/layout/portal';

export default async function TrainerPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout area="trainer" rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
