import { Suspense } from 'react';
import {
  TrainerProfileDialog,
  TrainerProfileModalSkeleton,
} from '@/features/trainers/profile/components/trainer-profile';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function ModalContent({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  const { section, tab } = await searchParams;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const resolvedSection =
    typeof section === 'string' ? section : typeof tab === 'string' ? tab : null;

  return <TrainerProfileDialog locale={locale} section={resolvedSection} />;
}

// Intercepts links to /{locale}/trainer/profile from any Trainer Portal page so the vertical
// profile modal opens over the current screen; closing returns to the previous page.
export default function TrainerProfileInModal(props: Props) {
  return (
    <Suspense fallback={<TrainerProfileModalSkeleton />}>
      <ModalContent {...props} />
    </Suspense>
  );
}
