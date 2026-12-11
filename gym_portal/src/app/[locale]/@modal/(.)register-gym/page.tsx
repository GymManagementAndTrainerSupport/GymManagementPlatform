import { Suspense } from 'react';
import { RegisterGymDialog } from '@/features/gym-registration';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function ModalContent({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  return <RegisterGymDialog locale={locale} searchParams={searchParams} />;
}

// Intercepts links to /register-gym from any public page: the registration opens in a modal over
// the current page, and closing it goes back. Opening /register-gym directly (reload, shared link)
// is handled by register-gym/page.tsx: the same modal over the home page.
// Everything async sits inside Suspense: every public page links here, so this route is
// prefetched from all of them and must not hold any of them up.
export default function RegisterGymInModal(props: Props) {
  return (
    <Suspense fallback={null}>
      <ModalContent {...props} />
    </Suspense>
  );
}
