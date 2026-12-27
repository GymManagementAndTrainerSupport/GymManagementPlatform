import type { AvailabilitySlot } from '../../schedule/types/trainer-schedule.types';

export type TrainerProfileSection =
  'overview' | 'personal' | 'professional' | 'image' | 'availability' | 'security';

export interface TrainerPersonalInfo {
  fullName: string;
  email: string | null;
  phone: string;
}

/**
 * Matches SRS FR-TRN-13 and `PublicTrainer` contract in trainer-directory:
 * photo, bio, specialties, certifications, yearsOfExperience, languages.
 * `isPublished` visibility is read-only for the trainer (controlled by Manager per FR-TRN-14).
 */
export interface TrainerProfessionalInfo {
  professionalTitle: string;
  bio: string | null;
  specialties: string[];
  certifications: string[];
  yearsOfExperience: number | null;
  languages: string[];
  isPublished: boolean;
}

export interface TrainerProfileRecord {
  trainerId: string;
  gymId: string;
  gymName: string;
  branches: string[];
  avatarUrl: string | null;
  personal: TrainerPersonalInfo;
  professional: TrainerProfessionalInfo;
  updatedAt: string;
}

export interface TrainerProfileData {
  profile: TrainerProfileRecord;
  availability: AvailabilitySlot[];
  branches: string[];
  source: 'mock' | 'api';
}

export type PersonalInfoInput = {
  fullName: string;
  email: string;
  phone: string;
};

export type PersonalInfoFieldErrors = Partial<Record<keyof PersonalInfoInput, string>>;

export type ProfessionalInfoInput = {
  professionalTitle: string;
  bio: string;
  specialties: string[];
  certifications: string[];
  yearsOfExperience: string;
  languages: string[];
};

export type ProfessionalInfoFieldErrors = Partial<
  Record<
    | 'professionalTitle'
    | 'bio'
    | 'specialties'
    | 'certifications'
    | 'yearsOfExperience'
    | 'languages',
    string
  >
>;

export type ProfileImageFieldErrors = {
  avatarUrl?: string;
};

export type PasswordChangeFieldErrors = Partial<
  Record<'currentPassword' | 'newPassword' | 'confirmPassword', string>
>;

export type ProfileTrainerContext = {
  trainerId: string;
  gymId?: string;
  gymName?: string | null;
  sessionFullName?: string;
  sessionAvatarUrl?: string | null;
};
