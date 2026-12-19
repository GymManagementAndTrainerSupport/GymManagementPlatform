import { PortalLayout } from '@/shared/layout/portal';

export default async function ManagerPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout area="manager" rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
