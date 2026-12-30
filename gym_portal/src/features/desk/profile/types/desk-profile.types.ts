export type DeskProfileSection = 'overview' | 'personal' | 'image' | 'security';

export interface DeskPersonalInfo {
  fullName: string;
  email: string | null;
  phone: string;
}

export interface DeskProfileRecord {
  receptionistId: string;
  gymId: string;
  gymName: string;
  branchId: string;
  branchName: string;
  roleLabel: string;
  accountStatus: string;
  permissionsSummary: string;
  avatarUrl: string | null;
  personal: DeskPersonalInfo;
  updatedAt: string;
}

export interface DeskProfileData {
  profile: DeskProfileRecord;
  source: 'mock' | 'api';
}

export type DeskPersonalInfoInput = {
  fullName: string;
  email: string;
  phone: string;
};

export type DeskPersonalInfoFieldErrors = Partial<Record<keyof DeskPersonalInfoInput, string>>;

export type ProfileDeskContext = {
  receptionistId: string;
  gymId?: string;
  gymName?: string | null;
  branchId?: string;
  branchName?: string;
  sessionFullName?: string;
  sessionAvatarUrl?: string | null;
};
