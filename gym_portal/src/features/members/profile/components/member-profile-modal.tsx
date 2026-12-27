'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  CameraIcon,
  HeartPulseIcon,
  ShieldCheckIcon,
  UserIcon,
} from '@/shared/ui/icons';
import { SharedAccountSecuritySection } from '@/shared/ui/profile/account-security-section';
import { SharedProfileImageSection } from '@/shared/ui/profile/profile-image-section';
import {
  ProfileModalFrame,
  type ProfileModalMenuItem,
} from '@/shared/ui/profile/profile-modal-frame';
import {
  changeMemberPasswordAction,
  saveMemberProfileImageAction,
} from '../actions';
import type {
  MemberProfileData,
  MemberProfileRecord,
  MemberProfileSection,
} from '../types/member-profile.types';
import { MemberFitnessProfileSection } from './sections/fitness-profile-section';
import { MemberPersonalInfoSection } from './sections/personal-info-section';

const SECTION_TITLES: Record<Exclude<MemberProfileSection, 'overview'>, string> = {
  personal: 'Personal Information',
  fitness: 'Fitness Profile',
  image: 'Profile Photo',
  security: 'Account & Security',
};

/**
 * Vertically oriented Member Profile modal opened from both the sidebar footer
 * profile block and the top header profile control.
 */
export function MemberProfileModal({
  open,
  locale,
  initialData,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  initialData: MemberProfileData;
  onClose: () => void;
}) {
  const router = useRouter();
  const [syncedInitial, setSyncedInitial] = useState(initialData);
  const [profile, setProfile] = useState<MemberProfileRecord>(initialData.profile);
  const [section, setSection] = useState<MemberProfileSection>('overview');
  const [isDirty, setIsDirty] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (syncedInitial !== initialData) {
    setSyncedInitial(initialData);
    setProfile(initialData.profile);
  }

  const handleClose = useCallback(() => {
    setSection('overview');
    setNotice(null);
    setIsDirty(false);
    onClose();
  }, [onClose]);

  const handleProfileSaved = (updated: MemberProfileRecord, savedMessage: string) => {
    setProfile(updated);
    setNotice(savedMessage);
    setIsDirty(false);
    router.refresh();
  };

  const menuItems: ProfileModalMenuItem<Exclude<MemberProfileSection, 'overview'>>[] = [
    {
      key: 'personal',
      label: 'Personal Information',
      icon: <UserIcon className="size-4.5" />,
    },
    {
      key: 'fitness',
      label: 'Fitness Profile',
      icon: <HeartPulseIcon className="size-4.5" />,
    },
    {
      key: 'image',
      label: 'Profile Photo',
      icon: <CameraIcon className="size-4.5" />,
    },
    {
      key: 'security',
      label: 'Account & Security',
      icon: <ShieldCheckIcon className="size-4.5" />,
    },
  ];

  return (
    <ProfileModalFrame
      open={open}
      fullName={profile.personal.fullName}
      subtitle={`Member · ${profile.gymName}`}
      metaLine={`Code ${profile.memberCode}`}
      avatarUrl={profile.avatarUrl}
      section={section}
      sectionTitle={section === 'overview' ? null : SECTION_TITLES[section]}
      menuItems={menuItems}
      isDirty={isDirty}
      notice={notice}
      onSelectSection={(target) => {
        setNotice(null);
        setIsDirty(false);
        setSection(target);
      }}
      onResetToOverview={() => {
        setNotice(null);
        setIsDirty(false);
        setSection('overview');
      }}
      onDirtyReset={() => {
        setNotice(null);
        setIsDirty(false);
      }}
      onClose={handleClose}
    >
      {section === 'personal' && (
        <MemberPersonalInfoSection
          locale={locale}
          profile={profile}
          onSaved={handleProfileSaved}
          onDirtyChange={setIsDirty}
        />
      )}

      {section === 'fitness' && (
        <MemberFitnessProfileSection
          locale={locale}
          profile={profile}
          onSaved={handleProfileSaved}
          onDirtyChange={setIsDirty}
        />
      )}

      {section === 'image' && (
        <SharedProfileImageSection
          fullName={profile.personal.fullName}
          avatarUrl={profile.avatarUrl}
          urlPlaceholder="https://example.com/member-photo.jpg"
          onDirtyChange={setIsDirty}
          onSaveAvatar={async (nextUrl) => {
            const result = await saveMemberProfileImageAction({ locale, avatarUrl: nextUrl });
            if (!result.ok) {
              return { ok: false, message: result.message };
            }
            handleProfileSaved(
              result.profile,
              result.profile.avatarUrl ? 'Profile photo updated.' : 'Profile photo removed.'
            );
            return { ok: true, avatarUrl: result.profile.avatarUrl };
          }}
        />
      )}

      {section === 'security' && (
        <SharedAccountSecuritySection
          locale={locale}
          accountInfo={[
            { label: 'Role', value: 'Member' },
            { label: 'Active gym', value: profile.gymName },
            { label: 'Member code', value: profile.memberCode },
            { label: 'Home branch', value: profile.branchName },
          ]}
          onDirtyChange={setIsDirty}
          onChangePassword={(input) => changeMemberPasswordAction({ locale, input })}
        />
      )}
    </ProfileModalFrame>
  );
}
