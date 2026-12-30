import type { OpeningHours, Weekday } from '@/features/gym-directory';

export type ManagerBranchStatus = 'ACTIVE' | 'INACTIVE';
export type BranchOpeningStatus = 'OPEN' | 'CLOSED' | 'INACTIVE';
export type BranchFacilityStatus = 'AVAILABLE' | 'UNAVAILABLE';

export interface BranchFacilityItem {
  id: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  status: BranchFacilityStatus;
}

export interface BranchPhotoItem {
  id: string;
  url: string;
  caption: string | null;
}

export interface ReusableFacilityPreset {
  id: string;
  name: string;
  description: string | null;
}

export interface BranchPackageLimit {
  packageName: string;
  maxBranches: number;
  currentBranchesCount: number;
}

export interface ManagerBranchRecord {
  id: string;
  gymId: string;
  name: string;
  description: string | null;
  address: string;
  locationLabel: string;
  phone: string;
  email: string | null;
  status: ManagerBranchStatus;
  openingHours: OpeningHours;
  facilities: BranchFacilityItem[];
  photos: BranchPhotoItem[];
  updatedAt: string;
}

export interface SaveFacilityInput {
  id: string;
  name: string;
  description: string;
  photoUrl: string;
  status: BranchFacilityStatus;
}

export interface DayHoursDraft {
  closed: boolean;
  open: string;
  close: string;
}

export type WeeklyHoursDraft = Record<Weekday, DayHoursDraft>;

export interface SaveBranchInput {
  name: string;
  description: string;
  address: string;
  locationLabel: string;
  phone: string;
  email: string;
  status: ManagerBranchStatus;
  timeZone: string;
  weeklyHours: WeeklyHoursDraft;
  facilities: SaveFacilityInput[];
  photoUrls: string[];
}

export type SaveBranchFieldErrors = Partial<
  Record<
    | 'name'
    | 'description'
    | 'address'
    | 'locationLabel'
    | 'phone'
    | 'email'
    | 'weeklyHours'
    | 'facilities'
    | 'photoUrls',
    string
  >
>;

export type BranchMutationResult =
  | {
      ok: true;
      branch: ManagerBranchRecord;
      packageLimit: BranchPackageLimit;
      source: 'mock' | 'api';
    }
  | { ok: false; message: string; fieldErrors?: SaveBranchFieldErrors; limitReached?: boolean };

export interface ManagerBranchesData {
  gym: { id: string; name: string };
  branches: ManagerBranchRecord[];
  packageLimit: BranchPackageLimit;
  facilityPresets: ReusableFacilityPreset[];
  generatedAt: string;
  source: 'mock' | 'api';
}
