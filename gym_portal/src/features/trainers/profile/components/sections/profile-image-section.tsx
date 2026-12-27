'use client';

import type { Locale } from '@/shared/i18n/config';
import { SharedProfileImageSection } from '@/shared/ui/profile/profile-image-section';
import { saveProfileImageAction } from '../../actions';
import type { TrainerProfileRecord } from '../../types/trainer-profile.types';

export function ProfileImageSection({
  locale,
  profile,
  onSaved,
  onDirtyChange,
}: {
  locale: Locale;
  profile: TrainerProfileRecord;
  onSaved: (updated: TrainerProfileRecord, notice: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  return (
    <SharedProfileImageSection
      fullName={profile.personal.fullName}
      avatarUrl={profile.avatarUrl}
      urlPlaceholder="https://example.com/coach-photo.jpg"
      onDirtyChange={onDirtyChange}
      onSaveAvatar={async (nextUrl) => {
        const result = await saveProfileImageAction({ locale, avatarUrl: nextUrl });
        if (!result.ok) {
          return { ok: false, message: result.message };
        }
        onSaved(
          result.profile,
          result.profile.avatarUrl ? 'Profile image updated.' : 'Profile image removed.'
        );
        return { ok: true, avatarUrl: result.profile.avatarUrl };
      }}
    />
  );
}
