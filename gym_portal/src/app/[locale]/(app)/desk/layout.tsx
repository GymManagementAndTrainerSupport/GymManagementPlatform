import { PortalLayout } from '@/shared/layout/portal';

export default async function DeskPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout area="desk" rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
