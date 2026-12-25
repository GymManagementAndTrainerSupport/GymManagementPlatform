import { PortalLayout } from '@/shared/layout/portal';
import { managerPortalConfig } from '@/shared/layout/portal/configs/manager.config';

export default async function ManagerPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout config={managerPortalConfig} rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
