import { PortalLayout } from '@/shared/layout/portal';
import { memberPortalConfig } from '@/shared/layout/portal/configs/member.config';

export default async function MemberPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout config={memberPortalConfig} rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
