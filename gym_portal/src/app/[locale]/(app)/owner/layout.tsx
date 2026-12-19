import { PortalLayout } from '@/shared/layout/portal';

export default async function OwnerPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout area="owner" rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
