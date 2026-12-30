export type ManagerProfileSection = 'overview' | 'personal' | 'image' | 'security';

export type ManagerGender = 'FEMALE' | 'MALE' | 'NOT_SPECIFIED';

export interface ManagerPersonalInfo {
  fullName: string;
  email: string | null;
  phone: string;
  gender: ManagerGender;
  dateOfBirth: string | null;
}

export interface ManagerProfileRecord {
  managerId: string;
  gymId: string;
  gymName: string;
  roleLabel: string;
  accountStatus: string;
  permissionsSummary: string;
  avatarUrl: string | null;
  personal: ManagerPersonalInfo;
  updatedAt: string;
}

export interface ManagerProfileData {
  profile: ManagerProfileRecord;
  source: 'mock' | 'api';
}

export type ManagerPersonalInfoInput = {
  fullName: string;
  email: string;
  phone: string;
  gender: ManagerGender;
  dateOfBirth: string;
};

export type ManagerPersonalInfoFieldErrors = Partial<
  Record<keyof ManagerPersonalInfoInput, string>
>;

export type ProfileManagerContext = {
  managerId: string;
  gymId?: string;
  gymName?: string | null;
  sessionFullName?: string;
  sessionAvatarUrl?: string | null;
};
