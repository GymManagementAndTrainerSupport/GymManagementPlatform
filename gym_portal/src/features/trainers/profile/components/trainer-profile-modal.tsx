'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  CalendarIcon,
  CameraIcon,
  CheckIcon,
  ChevronLeftIcon,
  CloseIcon,
  DumbbellIcon,
  ShieldCheckIcon,
  UserIcon,
} from '@/shared/ui/icons';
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
import { ImageLightbox } from './image-lightbox';
import { ProfileAvatarRing } from './profile-avatar-ring';

const SECTION_TITLES: Record<Exclude<TrainerProfileSection, 'overview'>, string> = {
  personal: 'Personal Information',
  professional: 'Professional Information',
  image: 'Profile Image',
  availability: 'Availability',
  security: 'Account & Security',
};

/**
 * Vertically oriented focused settings modal for Trainer – My Profile.
 * Top-center avatar + name + professional title above a scrollable section hub.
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
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const [profile, setProfile] = useState<TrainerProfileRecord>(initialData.profile);
  const [availability, setAvailability] = useState(initialData.availability);
  const [section, setSection] = useState<TrainerProfileSection>(initialSection);
  const [isDirty, setIsDirty] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'back' | 'close' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.classList.add('overflow-hidden');
    return () => {
      dialog?.close();
      document.documentElement.classList.remove('overflow-hidden');
    };
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [section]);

  const performClose = useCallback(() => {
    if (closeHref) router.replace(closeHref, { scroll: false });
    else router.back();
  }, [closeHref, router]);

  const requestClose = useCallback(() => {
    if (isDirty) {
      setPendingAction('close');
      return;
    }
    performClose();
  }, [isDirty, performClose]);

  const requestBack = useCallback(() => {
    if (isDirty) {
      setPendingAction('back');
      return;
    }
    setNotice(null);
    setSection('overview');
  }, [isDirty]);

  const confirmDiscard = () => {
    const action = pendingAction;
    setPendingAction(null);
    setIsDirty(false);
    setNotice(null);
    if (action === 'close') {
      performClose();
    } else {
      setSection('overview');
    }
  };

  const openSection = (target: Exclude<TrainerProfileSection, 'overview'>) => {
    setPendingAction(null);
    setNotice(null);
    setIsDirty(false);
    setSection(target);
  };

  const handleProfileSaved = (updated: TrainerProfileRecord, savedMessage: string) => {
    setProfile(updated);
    setNotice(savedMessage);
    setIsDirty(false);
    router.refresh();
  };

  const menuItems: Array<{
    key: Exclude<TrainerProfileSection, 'overview'>;
    label: string;
    icon: React.ReactNode;
  }> = [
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
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (lightboxOpen) {
          setLightboxOpen(false);
          return;
        }
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
      className="font-display relative m-auto flex h-[min(86dvh,42rem)] w-[calc(100%-1.5rem)] max-w-[24rem] flex-col overflow-hidden rounded-lg border border-white/10 bg-zinc-950 p-0 text-white shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      {/* Close Button on Overview / Navigation Header inside Sub-sections */}
      {section === 'overview' ? (
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close profile"
          className="focus-visible:outline-brand-400 absolute top-3 right-3 z-10 grid size-8 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4.5" />
        </button>
      ) : (
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-black/35 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={requestBack}
              className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 pr-2 text-xs font-semibold text-white/75 hover:text-white focus-visible:outline-2"
            >
              <ChevronLeftIcon className="size-4" />
              <span>Back</span>
            </button>
            <span aria-hidden="true" className="text-white/25">
              |
            </span>
            <h2 id={titleId} className="truncate text-sm font-semibold text-white">
              {SECTION_TITLES[section]}
            </h2>
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close profile"
            className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded-md text-white/65 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4.5" />
          </button>
        </header>
      )}

      {/* Unsaved-Changes Confirmation Guard */}
      {pendingAction && (
        <div
          role="alertdialog"
          aria-label="Unsaved changes confirmation"
          className="shrink-0 border-b border-amber-300/30 bg-amber-400/15 px-4 py-3 text-xs text-amber-100"
        >
          <p className="font-semibold">You have unsaved changes.</p>
          <p className="mt-0.5 text-amber-100/80">Discard your edits and continue?</p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="border border-white/25 bg-black/50 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10"
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={confirmDiscard}
              className="bg-amber-300 px-3 py-1 text-xs font-semibold text-black hover:bg-amber-200"
            >
              Discard Changes
            </button>
          </div>
        </div>
      )}

      {/* Independently Scrollable Modal Content */}
      <div ref={bodyRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {section === 'overview' ? (
          <div className="pb-4">
            {/* Top-Center Profile Identity Header */}
            <div className="flex flex-col items-center px-6 pt-7 pb-5 text-center">
              <ProfileAvatarRing
                name={profile.personal.fullName}
                avatarUrl={profile.avatarUrl}
                sizeClass="size-20"
                onOpen={() => setLightboxOpen(true)}
              />

              <h2 id={titleId} className="mt-3 text-base font-semibold text-white">
                {profile.personal.fullName}
              </h2>
              <p className="text-brand-400 mt-0.5 text-xs font-medium">
                {profile.professional.professionalTitle || 'Trainer'}
              </p>
            </div>

            {/* Clean Flat Section Navigation List */}
            <nav aria-label="Profile sections" className="space-y-0.5">
              {menuItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => openSection(item.key)}
                  className="focus-visible:outline-brand-400 flex w-full items-center gap-4 px-6 py-3 text-left text-white/90 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 motion-safe:transition-colors"
                >
                  <span className="shrink-0 text-white/60">{item.icon}</span>
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        ) : (
          <div className="p-5">
            {notice && (
              <div
                role="status"
                className="bg-brand-400/15 text-brand-200 mb-4 flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium"
              >
                <CheckIcon className="text-brand-400 size-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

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
          </div>
        )}
      </div>

      {lightboxOpen && profile.avatarUrl && (
        <ImageLightbox
          src={profile.avatarUrl}
          alt={profile.personal.fullName}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </dialog>
  );
}
