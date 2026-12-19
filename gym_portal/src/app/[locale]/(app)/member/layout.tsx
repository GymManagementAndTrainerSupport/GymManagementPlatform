import { PortalLayout } from '@/shared/layout/portal';

export default async function MemberPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout area="member" rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
