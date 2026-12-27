import { PortalLayout } from '@/shared/layout/portal';
import { deskPortalConfig } from '@/shared/layout/portal/configs/desk.config';

export default async function DeskPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout config={deskPortalConfig} rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
