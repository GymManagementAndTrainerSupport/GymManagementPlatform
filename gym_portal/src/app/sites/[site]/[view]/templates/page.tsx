import type { Metadata } from 'next';
import { TemplatePickerPage, type SiteParams } from '@/features/gym-site';

// Development-only template picker (see TemplatePickerPage).
export const metadata: Metadata = {
  title: 'Website template',
  robots: { index: false, follow: false },
};

export default function Page({ params }: { params: SiteParams }) {
  return <TemplatePickerPage params={params} />;
}
