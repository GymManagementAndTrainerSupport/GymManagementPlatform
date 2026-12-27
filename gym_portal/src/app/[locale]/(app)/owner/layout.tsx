import { PortalLayout } from '@/shared/layout/portal';
import { ownerPortalConfig } from '@/shared/layout/portal/configs/owner.config';

export default async function OwnerPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout config={ownerPortalConfig} rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
