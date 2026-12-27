'use client';

import type { Locale } from '@/shared/i18n/config';
import { SharedAccountSecuritySection } from '@/shared/ui/profile/account-security-section';
import { changeTrainerPasswordAction } from '../../actions';
import type { TrainerProfileRecord } from '../../types/trainer-profile.types';

export function AccountSecuritySection({
  locale,
  profile,
  onDirtyChange,
}: {
  locale: Locale;
  profile: TrainerProfileRecord;
  onDirtyChange: (dirty: boolean) => void;
}) {
  return (
    <SharedAccountSecuritySection
      locale={locale}
      accountInfo={[
        { label: 'Role', value: 'Trainer' },
        { label: 'Active gym', value: profile.gymName },
      ]}
      onDirtyChange={onDirtyChange}
      onChangePassword={(input) => changeTrainerPasswordAction({ locale, input })}
    />
  );
}
