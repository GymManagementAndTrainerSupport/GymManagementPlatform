import { Suspense } from 'react';
import { SiteFrame } from '@/features/gym-site';

// One gym's website frame: its brand colours, template fonts and language.
export default function GymSiteLayout({ children, params }: LayoutProps<'/sites/[site]/[view]'>) {
  return (
    <Suspense fallback={null}>
      <SiteFrame params={params}>{children}</SiteFrame>
    </Suspense>
  );
}
