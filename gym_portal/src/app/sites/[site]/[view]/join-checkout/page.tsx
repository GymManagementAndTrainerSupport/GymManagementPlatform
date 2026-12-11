import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SampleCheckout } from '@/features/gym-site/join/api/mock/sample-checkout';

// Development-only stand-in for Chapa's checkout (see SampleCheckout). 404 without sample data.
export const metadata: Metadata = {
  title: 'Sample payment (development)',
  robots: { index: false, follow: false },
};

export default function Page({ searchParams }: PageProps<'/sites/[site]/[view]/join-checkout'>) {
  return (
    <Suspense fallback={null}>
      <SampleCheckout searchParams={searchParams} />
    </Suspense>
  );
}
