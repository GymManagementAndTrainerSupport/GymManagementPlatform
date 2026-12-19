import { PortalLayout } from '@/shared/layout/portal';

export default async function AdminPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout area="admin" rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
