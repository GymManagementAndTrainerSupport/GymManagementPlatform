'use client';

import type { Locale } from '@/shared/i18n/config';
import { usePortalProfileModal } from '@/shared/layout/portal/portal-profile-modal-context';
import type { ManagerProfileData } from '../types/manager-profile.types';
import { ManagerProfileModal } from './manager-profile-modal';

/** Connects ManagerProfileModal to the shared sidebar/header modal open state. */
export function ManagerProfileModalHost({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: ManagerProfileData;
}) {
  const { open, closeProfileModal } = usePortalProfileModal();

  return (
    <ManagerProfileModal
      open={open}
      locale={locale}
      initialData={initialData}
      onClose={closeProfileModal}
    />
  );
}
