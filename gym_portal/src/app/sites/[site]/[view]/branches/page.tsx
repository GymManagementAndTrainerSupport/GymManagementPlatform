import { SitePage, siteMetadata, type SiteParams } from '@/features/gym-site';

export const generateMetadata = ({ params }: { params: SiteParams }) =>
  siteMetadata(params, 'branches');

export default function Page({ params }: { params: SiteParams }) {
  return <SitePage params={params} page="branches" />;
}
