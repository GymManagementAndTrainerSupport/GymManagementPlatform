import { PortalRoutePlaceholder } from '@/shared/layout/portal';

export default function Page({ params }: { params: Promise<{ locale: string; slug: string[] }> }) {
  return <PortalRoutePlaceholder area="owner" params={params} />;
}
