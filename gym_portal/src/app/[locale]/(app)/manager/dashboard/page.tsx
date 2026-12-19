import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { PortalFeaturePlaceholder } from '@/shared/layout/portal';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  return <PortalFeaturePlaceholder area="manager" locale={locale} slug="dashboard" />;
}
