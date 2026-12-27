'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  CalendarIcon,
  CameraIcon,
  DumbbellIcon,
  ShieldCheckIcon,
  UserIcon,
} from '@/shared/ui/icons';
import {
  ProfileModalFrame,
  type ProfileModalMenuItem,
} from '@/shared/ui/profile/profile-modal-frame';
import type {
  TrainerProfileData,
  TrainerProfileRecord,
  TrainerProfileSection,
} from '../types/trainer-profile.types';
import { AccountSecuritySection } from './sections/account-security-section';
import { AvailabilitySection } from './sections/availability-section';
import { PersonalInfoSection } from './sections/personal-info-section';
import { ProfessionalInfoSection } from './sections/professional-info-section';
import { ProfileImageSection } from './sections/profile-image-section';

const SECTION_TITLES: Record<Exclude<TrainerProfileSection, 'overview'>, string> = {
  personal: 'Personal Information',
  professional: 'Professional Information',
  image: 'Profile Image',
  availability: 'Availability',
  security: 'Account & Security',
};

/**
 * Vertically oriented focused settings modal for Trainer – My Profile.
 * Reuses shared ProfileModalFrame above trainer-specific sections.
 */
export function TrainerProfileModal({
  locale,
  initialData,
  initialSection = 'overview',
  closeHref,
}: {
  locale: Locale;
  initialData: TrainerProfileData;
  initialSection?: TrainerProfileSection;
  /** Target path when opened directly via URL; soft-navigated modals call router.back(). */
  closeHref?: string;
}) {
  const router = useRouter();

  const [profile, setProfile] = useState<TrainerProfileRecord>(initialData.profile);
  const [availability, setAvailability] = useState(initialData.availability);
  const [section, setSection] = useState<TrainerProfileSection>(initialSection);
  const [isDirty, setIsDirty] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const performClose = useCallback(() => {
    if (closeHref) router.replace(closeHref, { scroll: false });
    else router.back();
  }, [closeHref, router]);

  const handleProfileSaved = (updated: TrainerProfileRecord, savedMessage: string) => {
    setProfile(updated);
    setNotice(savedMessage);
    setIsDirty(false);
    router.refresh();
  };

  const menuItems: ProfileModalMenuItem<Exclude<TrainerProfileSection, 'overview'>>[] = [
    {
      key: 'personal',
      label: 'Personal Information',
      icon: <UserIcon className="size-4.5" />,
    },
    {
      key: 'professional',
      label: 'Professional Information',
      icon: <DumbbellIcon className="size-4.5" />,
    },
    {
      key: 'image',
      label: 'Profile Image',
      icon: <CameraIcon className="size-4.5" />,
    },
    {
      key: 'availability',
      label: 'Availability',
      icon: <CalendarIcon className="size-4.5" />,
    },
    {
      key: 'security',
      label: 'Account & Security',
      icon: <ShieldCheckIcon className="size-4.5" />,
    },
  ];

  return (
    <ProfileModalFrame
      fullName={profile.personal.fullName}
      subtitle={profile.professional.professionalTitle || 'Trainer'}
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
      onClose={performClose}
    >
      {section === 'personal' && (
        <PersonalInfoSection
          locale={locale}
          profile={profile}
          onSaved={handleProfileSaved}
          onDirtyChange={setIsDirty}
        />
      )}

      {section === 'professional' && (
        <ProfessionalInfoSection
          locale={locale}
          profile={profile}
          onSaved={handleProfileSaved}
          onDirtyChange={setIsDirty}
        />
      )}

      {section === 'image' && (
        <ProfileImageSection
          locale={locale}
          profile={profile}
          onSaved={handleProfileSaved}
          onDirtyChange={setIsDirty}
        />
      )}

      {section === 'availability' && (
        <AvailabilitySection
          locale={locale}
          availability={availability}
          branches={initialData.branches}
          onAvailabilityChange={(next, savedMessage) => {
            setAvailability(next);
            setNotice(savedMessage);
            router.refresh();
          }}
          onDirtyChange={setIsDirty}
        />
      )}

      {section === 'security' && (
        <AccountSecuritySection
          locale={locale}
          profile={profile}
          onDirtyChange={setIsDirty}
        />
      )}
    </ProfileModalFrame>
  );
}
