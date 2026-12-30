export type StaffRole = 'RECEPTIONIST' | 'TRAINER';
export type StaffAccountStatus = 'ACTIVE' | 'INACTIVE';

export interface StaffBranchOption {
  id: string;
  name: string;
}

export interface TrainerProfessionalDetails {
  professionalTitle: string;
  bio: string | null;
  specialties: string[];
  certifications: string[];
  yearsOfExperience: number | null;
  languages: string[];
  isPublished: boolean;
  publicSlug: string | null;
}

export interface StaffMemberRecord {
  id: string;
  gymId: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  role: StaffRole;
  branchIds: string[];
  branchNames: string[];
  status: StaffAccountStatus;
  createdAt: string;
  lastActiveAt: string | null;
  trainerProfile: TrainerProfessionalDetails | null;
}

export interface ManagerStaffQuery {
  search: string;
  role: 'all' | StaffRole;
  branchId: string;
  status: 'all' | StaffAccountStatus;
  page: number;
}

export interface SaveStaffInput {
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  role: StaffRole;
  branchIds: string[];
  status: StaffAccountStatus;
  // Trainer-specific fields (ignored/cleared for Receptionist accounts)
  professionalTitle: string;
  bio: string;
  specialties: string[];
  certifications: string[];
  yearsOfExperience: string;
  languages: string[];
  isPublished: boolean;
}

export type SaveStaffFieldErrors = Partial<
  Record<
    | 'fullName'
    | 'email'
    | 'phone'
    | 'avatarUrl'
    | 'role'
    | 'branchIds'
    | 'professionalTitle'
    | 'bio'
    | 'yearsOfExperience',
    string
  >
>;

export type StaffMutationResult =
  | {
      ok: true;
      staff: StaffMemberRecord;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: SaveStaffFieldErrors;
    };

export interface ManagerStaffData {
  gym: {
    id: string;
    name: string;
  };
  staff: StaffMemberRecord[];
  branches: StaffBranchOption[];
  generatedAt: string;
  source: 'mock' | 'api';
}
