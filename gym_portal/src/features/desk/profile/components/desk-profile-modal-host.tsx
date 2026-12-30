'use client';

import type { Locale } from '@/shared/i18n/config';
import { usePortalProfileModal } from '@/shared/layout/portal/portal-profile-modal-context';
import type { DeskProfileData } from '../types/desk-profile.types';
import { DeskProfileModal } from './desk-profile-modal';

/** Connects DeskProfileModal to the shared sidebar/header modal open state. */
export function DeskProfileModalHost({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: DeskProfileData;
}) {
  const { open, closeProfileModal } = usePortalProfileModal();

  return (
    <DeskProfileModal
      open={open}
      locale={locale}
      initialData={initialData}
      onClose={closeProfileModal}
    />
  );
}
