// Development mock data for Manager Staff & Trainers while backend APIs are not yet implemented.
// Consumed only via manager-staff.service.ts (never imported directly by UI components).
import type {
  ManagerStaffData,
  StaffBranchOption,
  StaffMemberRecord,
} from '../types/manager-staff.types';

const staffStore: Map<string, StaffMemberRecord[]> = ((
  globalThis as { __mockManagerStaffStore?: Map<string, StaffMemberRecord[]> }
).__mockManagerStaffStore ??= new Map());

export function getMockBranchesForGym(gymId: string): StaffBranchOption[] {
  if (gymId === 'mock-gym-b') {
    return [{ id: 'branch-b-piassa', name: 'Piassa Branch' }];
  }
  return [
    { id: 'branch-a-bole', name: 'Bole Main Branch' },
    { id: 'branch-a-kazanchis', name: 'Kazanchis Branch' },
  ];
}

function isoDayOffset(baseDate: Date, offsetDays: number, hourUtc = 9): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(hourUtc, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function buildSeedStaff(gymId: string, now: Date): StaffMemberRecord[] {
  if (gymId === 'mock-gym-b') {
    return [
      {
        id: 'staff-b-rec-1',
        gymId,
        fullName: 'Meron Tadesse',
        email: 'meron.desk@samplegymb.example',
        phone: '0911220301',
        avatarUrl: null,
        role: 'RECEPTIONIST',
        branchIds: ['branch-b-piassa'],
        branchNames: ['Piassa Branch'],
        status: 'ACTIVE',
        createdAt: isoDayOffset(now, -160),
        lastActiveAt: isoDayOffset(now, 0, 11),
        trainerProfile: null,
      },
      {
        id: 'staff-b-tr-1',
        gymId,
        fullName: 'Dawit Coach',
        email: 'dawit.coach@samplegymb.example',
        phone: '0911220302',
        avatarUrl: null,
        role: 'TRAINER',
        branchIds: ['branch-b-piassa'],
        branchNames: ['Piassa Branch'],
        status: 'ACTIVE',
        createdAt: isoDayOffset(now, -210),
        lastActiveAt: isoDayOffset(now, -1, 16),
        trainerProfile: {
          professionalTitle: 'Strength & Conditioning Coach',
          bio: 'Focuses on compound lifting fundamentals and progressive strength blocks.',
          specialties: ['Strength Training', 'Hypertrophy'],
          certifications: ['CSCS'],
          yearsOfExperience: 6,
          languages: ['English', 'Amharic'],
          isPublished: true,
          publicSlug: 'dawit-coach',
        },
      },
    ];
  }

  return [
    {
      id: 'staff-a-rec-1',
      gymId,
      fullName: 'Hana Receptionist',
      email: 'receptionist@gmail.com',
      phone: '0911000204',
      avatarUrl: null,
      role: 'RECEPTIONIST',
      branchIds: ['branch-a-bole'],
      branchNames: ['Bole Main Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -240),
      lastActiveAt: isoDayOffset(now, 0, 10),
      trainerProfile: null,
    },
    {
      id: 'staff-a-tr-1',
      gymId,
      fullName: 'Yonas Trainer',
      email: 'trainer@gmail.com',
      phone: '0911000205',
      avatarUrl: null,
      role: 'TRAINER',
      branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -320),
      lastActiveAt: isoDayOffset(now, 0, 8),
      trainerProfile: {
        professionalTitle: 'Senior Performance Coach',
        bio: 'Helps busy professionals build sustainable strength, posture, and cardio conditioning.',
        specialties: ['Strength Training', 'Fat Loss', 'Mobility'],
        certifications: ['NASM-CPT', 'Precision Nutrition L1'],
        yearsOfExperience: 7,
        languages: ['English', 'Amharic'],
        isPublished: true,
        publicSlug: 'yonas-trainer',
      },
    },
    {
      id: 'staff-a-tr-2',
      gymId,
      fullName: 'Tigist Coach',
      email: 'tigist.coach@samplegyma.example',
      phone: '0911450202',
      avatarUrl: null,
      role: 'TRAINER',
      branchIds: ['branch-a-kazanchis'],
      branchNames: ['Kazanchis Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -190),
      lastActiveAt: isoDayOffset(now, -1, 15),
      trainerProfile: {
        professionalTitle: 'Functional & Mobility Trainer',
        bio: 'Specializes in beginner-friendly movement patterns, core stability, and fat loss.',
        specialties: ['Mobility', 'Core & Posture', 'HIIT'],
        certifications: ['ACE-CPT', 'First Aid / CPR'],
        yearsOfExperience: 5,
        languages: ['English', 'Amharic', 'Afan Oromo'],
        isPublished: true,
        publicSlug: 'tigist-coach',
      },
    },
    {
      id: 'staff-a-rec-2',
      gymId,
      fullName: 'Selamawit Bekele',
      email: 'selam.desk@samplegyma.example',
      phone: '0911450203',
      avatarUrl: null,
      role: 'RECEPTIONIST',
      branchIds: ['branch-a-kazanchis'],
      branchNames: ['Kazanchis Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -145),
      lastActiveAt: isoDayOffset(now, 0, 9),
      trainerProfile: null,
    },
    {
      id: 'staff-a-tr-3',
      gymId,
      fullName: 'Abel Girma',
      email: 'abel.girma@samplegyma.example',
      phone: '0911450204',
      avatarUrl: null,
      role: 'TRAINER',
      branchIds: ['branch-a-bole'],
      branchNames: ['Bole Main Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -80),
      lastActiveAt: isoDayOffset(now, -2, 17),
      trainerProfile: {
        professionalTitle: 'Hypertrophy & Conditioning Coach',
        bio: 'Structured barbell and machine programming tailored to intermediate lifters.',
        specialties: ['Hypertrophy', 'Athletic Conditioning'],
        certifications: ['ISSA-CPT'],
        yearsOfExperience: 4,
        languages: ['Amharic', 'English'],
        isPublished: false,
        publicSlug: 'abel-girma',
      },
    },
    {
      id: 'staff-a-rec-3',
      gymId,
      fullName: 'Nahom Tesfaye',
      email: 'nahom.desk@samplegyma.example',
      phone: '0911450205',
      avatarUrl: null,
      role: 'RECEPTIONIST',
      branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -110),
      lastActiveAt: isoDayOffset(now, -1, 13),
      trainerProfile: null,
    },
    {
      id: 'staff-a-tr-4',
      gymId,
      fullName: 'Mahi Alemayehu',
      email: 'mahi.coach@samplegyma.example',
      phone: '0911450206',
      avatarUrl: null,
      role: 'TRAINER',
      branchIds: ['branch-a-kazanchis'],
      branchNames: ['Kazanchis Branch'],
      status: 'INACTIVE',
      createdAt: isoDayOffset(now, -390),
      lastActiveAt: isoDayOffset(now, -38, 12),
      trainerProfile: {
        professionalTitle: 'Wellness & Strength Coach',
        bio: 'Former evening class coach on extended leave.',
        specialties: ['Fat Loss', 'Core & Posture'],
        certifications: ['ACE-CPT'],
        yearsOfExperience: 3,
        languages: ['English', 'Amharic'],
        isPublished: false,
        publicSlug: 'mahi-alemayehu',
      },
    },
    {
      id: 'staff-a-rec-4',
      gymId,
      fullName: 'Biruk Alemu',
      email: 'biruk.desk@samplegyma.example',
      phone: '0911450207',
      avatarUrl: null,
      role: 'RECEPTIONIST',
      branchIds: ['branch-a-bole'],
      branchNames: ['Bole Main Branch'],
      status: 'INACTIVE',
      createdAt: isoDayOffset(now, -280),
      lastActiveAt: isoDayOffset(now, -45, 18),
      trainerProfile: null,
    },
    {
      id: 'staff-a-tr-5',
      gymId,
      fullName: 'Eleni Kebede',
      email: 'eleni.coach@samplegyma.example',
      phone: '0911450208',
      avatarUrl: null,
      role: 'TRAINER',
      branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
      status: 'ACTIVE',
      createdAt: isoDayOffset(now, -65),
      lastActiveAt: isoDayOffset(now, 0, 7),
      trainerProfile: {
        professionalTitle: 'HIIT & Conditioning Specialist',
        bio: 'High-energy conditioning sessions focused on endurance and safe form.',
        specialties: ['HIIT', 'Athletic Conditioning', 'Mobility'],
        certifications: ['NASM-CPT', 'First Aid / CPR'],
        yearsOfExperience: 4,
        languages: ['English', 'Amharic'],
        isPublished: true,
        publicSlug: 'eleni-kebede',
      },
    },
  ];
}

export function getOrSeedMockStaff(gymId: string, now: Date): StaffMemberRecord[] {
  const existing = staffStore.get(gymId);
  if (existing) return existing;
  const seeded = buildSeedStaff(gymId, now);
  staffStore.set(gymId, seeded);
  return seeded;
}

export function saveMockStaffList(gymId: string, list: StaffMemberRecord[]): void {
  staffStore.set(gymId, list);
}

export function resetMockManagerStaffForTest(): void {
  staffStore.clear();
}

export function createMockManagerStaffData(
  options: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): ManagerStaffData {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondaryGym = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondaryGym ? 'Sample Gym B' : 'Sample Gym A');

  const staff = getOrSeedMockStaff(gymId, now).map((item) => ({
    ...item,
    branchIds: [...item.branchIds],
    branchNames: [...item.branchNames],
    trainerProfile: item.trainerProfile
      ? {
          ...item.trainerProfile,
          specialties: [...item.trainerProfile.specialties],
          certifications: [...item.trainerProfile.certifications],
          languages: [...item.trainerProfile.languages],
        }
      : null,
  }));

  return {
    gym: { id: gymId, name: gymName },
    staff,
    branches: getMockBranchesForGym(gymId),
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
