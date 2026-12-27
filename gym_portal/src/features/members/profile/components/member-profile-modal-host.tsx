'use client';

import { usePortalProfileModal } from '@/shared/layout/portal/portal-profile-modal-context';
import type { Locale } from '@/shared/i18n/config';
import type { MemberProfileData } from '../types/member-profile.types';
import { MemberProfileModal } from './member-profile-modal';

/** Connects MemberProfileModal to the shared sidebar/header modal open state. */
export function MemberProfileModalHost({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberProfileData;
}) {
  const { open, closeProfileModal } = usePortalProfileModal();

  return (
    <MemberProfileModal
      open={open}
      locale={locale}
      initialData={initialData}
      onClose={closeProfileModal}
    />
  );
}
