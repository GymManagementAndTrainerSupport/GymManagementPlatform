import { PortalLayout } from '@/shared/layout/portal';
import { trainerPortalConfig } from '@/shared/layout/portal/configs/trainer.config';

export default async function TrainerPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <PortalLayout config={trainerPortalConfig} rawLocale={locale}>
      {children}
    </PortalLayout>
  );
}
