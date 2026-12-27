import { PortalLayout } from '@/shared/layout/portal';
import { adminPortalConfig } from '@/shared/layout/portal/configs/admin.config';

export default async function AdminPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout config={adminPortalConfig} rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
