import { matchesMemberPhone } from '@/shared/utils/member-code';
import {
  cleanTagList,
  validateAvatarUrl,
  validateBasePersonalInfo,
} from '@/shared/utils/profile-rules';
import type {
  ManagerStaffQuery,
  SaveStaffFieldErrors,
  SaveStaffInput,
  StaffBranchOption,
  StaffMemberRecord,
  StaffRole,
} from '../types/manager-staff.types';

export const STAFF_PAGE_SIZE = 8;

export const DEFAULT_STAFF_QUERY: ManagerStaffQuery = {
  search: '',
  role: 'all',
  branchId: 'all',
  status: 'all',
  page: 1,
};

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  RECEPTIONIST: 'Receptionist',
  TRAINER: 'Trainer',
};

export const TRAINER_SPECIALTY_SUGGESTIONS = [
  'Strength Training',
  'Fat Loss',
  'Mobility',
  'HIIT',
  'Hypertrophy',
  'Athletic Conditioning',
  'Core & Posture',
] as const;

export const TRAINER_CERTIFICATION_SUGGESTIONS = [
  'NASM-CPT',
  'ACE-CPT',
  'CSCS',
  'ISSA-CPT',
  'Precision Nutrition L1',
  'First Aid / CPR',
] as const;

export const TRAINER_LANGUAGE_SUGGESTIONS = [
  'English',
  'Amharic',
  'Afan Oromo',
  'Tigrigna',
] as const;

export function resolveInitialRoleFilter(rawTab?: string): 'all' | StaffRole {
  if (rawTab === 'receptionists') return 'RECEPTIONIST';
  if (rawTab === 'trainers' || rawTab === 'assignments' || rawTab === 'public-profiles') {
    return 'TRAINER';
  }
  return 'all';
}

export function slugifyTrainerName(fullName: string): string {
  return fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function filterAndSortStaff(
  staff: StaffMemberRecord[],
  query: ManagerStaffQuery
): StaffMemberRecord[] {
  const term = query.search.trim().toLowerCase();

  return staff
    .filter((member) => {
      if (query.role !== 'all' && member.role !== query.role) return false;
      if (query.status !== 'all' && member.status !== query.status) return false;
      if (query.branchId !== 'all' && !member.branchIds.includes(query.branchId)) return false;

      if (!term) return true;
      if (member.fullName.toLowerCase().includes(term)) return true;
      if (member.email.toLowerCase().includes(term)) return true;
      return matchesMemberPhone(member.phone, term);
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export function isStaffFiltered(query: ManagerStaffQuery): boolean {
  return (
    query.search.trim() !== '' ||
    query.role !== 'all' ||
    query.branchId !== 'all' ||
    query.status !== 'all'
  );
}

export function validateStaffInput(
  input: SaveStaffInput,
  existingStaff: StaffMemberRecord[],
  validBranches: StaffBranchOption[],
  editingId?: string
): SaveStaffFieldErrors {
  const baseErrors = validateBasePersonalInfo({
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
  });

  const errors: SaveStaffFieldErrors = { ...baseErrors };

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!normalizedEmail) {
    errors.email = 'Email address is required.';
  } else if (
    !errors.email &&
    existingStaff.some(
      (member) => member.id !== editingId && member.email.toLowerCase() === normalizedEmail
    )
  ) {
    errors.email = 'A staff account with this email already exists in this gym.';
  }

  const avatarError = validateAvatarUrl(input.avatarUrl);
  if (avatarError.avatarUrl) {
    errors.avatarUrl = avatarError.avatarUrl;
  }

  if (input.role !== 'RECEPTIONIST' && input.role !== 'TRAINER') {
    errors.role = 'Role must be Receptionist or Trainer.';
  }

  const validBranchIds = new Set(validBranches.map((branch) => branch.id));
  const selectedValidBranches = input.branchIds.filter((id) => validBranchIds.has(id));
  if (selectedValidBranches.length === 0) {
    errors.branchIds = 'Select at least one assigned branch.';
  }

  if (input.role === 'TRAINER') {
    if (input.professionalTitle.trim().length > 80) {
      errors.professionalTitle = 'Title must be 80 characters or fewer.';
    }
    if (input.bio.trim().length > 600) {
      errors.bio = 'Bio must be 600 characters or fewer.';
    }
    const rawYears = input.yearsOfExperience.trim();
    if (rawYears !== '') {
      const parsed = Number(rawYears);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 60) {
        errors.yearsOfExperience = 'Enter a whole number between 0 and 60.';
      }
    }
  }

  return errors;
}

export function normalizeTrainerProfileInput(input: SaveStaffInput, existingSlug?: string | null) {
  const rawYears = input.yearsOfExperience.trim();
  const parsedYears = rawYears === '' ? null : Number(rawYears);

  return {
    professionalTitle: input.professionalTitle.trim() || 'Personal Trainer',
    bio: input.bio.trim() || null,
    specialties: cleanTagList(input.specialties),
    certifications: cleanTagList(input.certifications),
    yearsOfExperience: parsedYears !== null && Number.isInteger(parsedYears) ? parsedYears : null,
    languages: cleanTagList(input.languages),
    isPublished: input.isPublished,
    publicSlug: existingSlug ?? (slugifyTrainerName(input.fullName) || null),
  };
}
