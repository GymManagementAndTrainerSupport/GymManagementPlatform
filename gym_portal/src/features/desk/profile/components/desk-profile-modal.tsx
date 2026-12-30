'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CameraIcon, ShieldCheckIcon, UserIcon } from '@/shared/ui/icons';
import { SharedAccountSecuritySection } from '@/shared/ui/profile/account-security-section';
import { SharedProfileImageSection } from '@/shared/ui/profile/profile-image-section';
import {
  ProfileModalFrame,
  type ProfileModalMenuItem,
} from '@/shared/ui/profile/profile-modal-frame';
import { changeDeskPasswordAction, saveDeskProfileImageAction } from '../actions';
import type {
  DeskProfileData,
  DeskProfileRecord,
  DeskProfileSection,
} from '../types/desk-profile.types';
import { DeskPersonalInfoSection } from './sections/personal-info-section';

const SECTION_TITLES: Record<Exclude<DeskProfileSection, 'overview'>, string> = {
  personal: 'Personal Information',
  image: 'Profile Photo',
  security: 'Account & Security',
};

/**
 * Vertically oriented Receptionist Profile modal opened from both the sidebar footer
 * profile block and the top header profile control. Reuses the shared portal profile components.
 */
export function DeskProfileModal({
  open,
  locale,
  initialData,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  initialData: DeskProfileData;
  onClose: () => void;
}) {
  const router = useRouter();
  const [syncedInitial, setSyncedInitial] = useState(initialData);
  const [profile, setProfile] = useState<DeskProfileRecord>(initialData.profile);
  const [section, setSection] = useState<DeskProfileSection>('overview');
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

  const handleProfileSaved = (updated: DeskProfileRecord, savedMessage: string) => {
    setProfile(updated);
    setNotice(savedMessage);
    setIsDirty(false);
    router.refresh();
  };

  const menuItems: ProfileModalMenuItem<Exclude<DeskProfileSection, 'overview'>>[] = [
    {
      key: 'personal',
      label: 'Personal Information',
      icon: <UserIcon className="size-4.5" />,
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
      subtitle={`${profile.roleLabel} · ${profile.gymName}`}
      metaLine={profile.branchName}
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
        <DeskPersonalInfoSection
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
          urlPlaceholder="https://example.com/receptionist-photo.jpg"
          onDirtyChange={setIsDirty}
          onSaveAvatar={async (nextUrl) => {
            const res = await saveDeskProfileImageAction({ locale, avatarUrl: nextUrl });
            if (!res.ok) return { ok: false, message: res.message };
            handleProfileSaved(
              res.profile,
              res.profile.avatarUrl ? 'Profile photo updated.' : 'Profile photo removed.'
            );
            return { ok: true, avatarUrl: res.profile.avatarUrl };
          }}
        />
      )}

      {section === 'security' && (
        <SharedAccountSecuritySection
          locale={locale}
          accountInfo={[
            { label: 'Role', value: profile.roleLabel },
            { label: 'Account status', value: profile.accountStatus },
            { label: 'Assigned gym', value: profile.gymName },
            { label: 'Assigned branch', value: profile.branchName },
            { label: 'Permissions', value: profile.permissionsSummary },
          ]}
          onChangePassword={(input) => changeDeskPasswordAction({ locale, input })}
          onDirtyChange={setIsDirty}
        />
      )}
    </ProfileModalFrame>
  );
}
