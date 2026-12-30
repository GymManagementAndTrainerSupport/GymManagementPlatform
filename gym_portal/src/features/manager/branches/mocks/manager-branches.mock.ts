// Development mock data for Manager Branches & Facilities.
// Consumed only via manager-branches.service.ts (never imported directly by UI components).
import type {
  BranchFacilityItem,
  BranchPackageLimit,
  ManagerBranchRecord,
  ManagerBranchesData,
  ReusableFacilityPreset,
} from '../types/manager-branches.types';

const branchesStore: Map<string, ManagerBranchRecord[]> = ((
  globalThis as { __mockManagerBranchesStore?: Map<string, ManagerBranchRecord[]> }
).__mockManagerBranchesStore ??= new Map());

export const REUSABLE_FACILITY_PRESETS: ReusableFacilityPreset[] = [
  { id: 'pre-cardio', name: 'Cardio area', description: 'Treadmills, bikes, and rowing machines.' },
  {
    id: 'pre-weights',
    name: 'Weight training area',
    description: 'Free weights, racks, and strength machines.',
  },
  { id: 'pre-pool', name: 'Swimming pool', description: 'Indoor lane pool for lap swimming.' },
  { id: 'pre-sauna', name: 'Sauna', description: 'Dry heat recovery sauna.' },
  {
    id: 'pre-shower',
    name: 'Shower and changing rooms',
    description: 'Clean showers and changing stalls.',
  },
  { id: 'pre-lockers', name: 'Lockers', description: 'Day-use and rental locker cabinets.' },
  {
    id: 'pre-studio',
    name: 'Group fitness studio',
    description: 'Open studio for HIIT and group classes.',
  },
  { id: 'pre-yoga', name: 'Yoga area', description: 'Quiet mat zone for mobility and yoga.' },
  { id: 'pre-parking', name: 'Parking', description: 'On-site member parking spaces.' },
  { id: 'pre-wifi', name: 'Wi-Fi', description: 'Complimentary wireless internet access.' },
  {
    id: 'pre-lounge',
    name: 'Lounge or relaxation area',
    description: 'Seating zone for cooldown and hydration.',
  },
];

function fac(
  id: string,
  name: string,
  description: string | null,
  status: 'AVAILABLE' | 'UNAVAILABLE' = 'AVAILABLE',
  photoUrl: string | null = null
): BranchFacilityItem {
  return { id, name, description, photoUrl, status };
}

function isoDayOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(9, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

export function getPackageLimitForGym(
  gymId: string,
  currentBranchesCount: number
): BranchPackageLimit {
  if (gymId === 'mock-gym-b') {
    return {
      packageName: 'Starter Package',
      maxBranches: 2,
      currentBranchesCount,
    };
  }
  return {
    packageName: 'Growth Package',
    maxBranches: 3,
    currentBranchesCount,
  };
}

function seedBranches(gymId: string, now: Date): ManagerBranchRecord[] {
  if (gymId === 'mock-gym-b') {
    return [
      {
        id: 'branch-b-piassa',
        gymId,
        name: 'Piassa Branch',
        description: 'Compact neighborhood gym focused on strength and everyday conditioning.',
        address: 'Churchill Avenue, Near Cinema Empire',
        locationLabel: 'Arada Sub-City, Addis Ababa',
        phone: '0115501122',
        email: 'piassa@samplegymb.example',
        status: 'ACTIVE',
        openingHours: {
          timeZone: 'Africa/Addis_Ababa',
          weekly: {
            mon: [{ open: '06:00', close: '21:30' }],
            tue: [{ open: '06:00', close: '21:30' }],
            wed: [{ open: '06:00', close: '21:30' }],
            thu: [{ open: '06:00', close: '21:30' }],
            fri: [{ open: '06:00', close: '21:30' }],
            sat: [{ open: '07:00', close: '19:00' }],
            sun: [],
          },
        },
        facilities: [
          fac('fb-1', 'Weight training area', 'Power racks and dumbbells.'),
          fac('fb-2', 'Cardio area', 'Treadmills and stationary bikes.'),
          fac('fb-3', 'Shower and changing rooms', 'Hot showers available.'),
          fac('fb-4', 'Lockers', 'Secure storage lockers.'),
        ],
        photos: [
          {
            id: 'pb-1',
            url: '/images/mock/gym-sites/floor-1.jpg',
            caption: 'Main training floor',
          },
        ],
        updatedAt: isoDayOffset(now, -12),
      },
    ];
  }

  return [
    {
      id: 'branch-a-bole',
      gymId,
      name: 'Bole Main Branch',
      description:
        'Flagship Sample Gym A location with full strength racks, cardio bay, studio classes, and recovery amenities.',
      address: 'Cameroon Street, Near Edna Mall, Bole',
      locationLabel: 'Bole Sub-City, Addis Ababa',
      phone: '0116624410',
      email: 'bole@samplegyma.example',
      status: 'ACTIVE',
      openingHours: {
        timeZone: 'Africa/Addis_Ababa',
        weekly: {
          mon: [{ open: '06:00', close: '22:00' }],
          tue: [{ open: '06:00', close: '22:00' }],
          wed: [{ open: '06:00', close: '22:00' }],
          thu: [{ open: '06:00', close: '22:00' }],
          fri: [{ open: '06:00', close: '22:00' }],
          sat: [{ open: '07:00', close: '20:00' }],
          sun: [],
        },
      },
      facilities: [
        fac('fa1-1', 'Weight training area', 'Power racks, Olympic platforms, and cable zone.'),
        fac('fa1-2', 'Cardio area', 'Treadmills, rowers, and stair climbers.'),
        fac('fa1-3', 'Group fitness studio', 'Scheduled HIIT, mobility, and core classes.'),
        fac('fa1-4', 'Lockers', 'Dedicated member rental locker wall.'),
        fac('fa1-5', 'Shower and changing rooms', 'Men and women changing suites.'),
        fac('fa1-6', 'Sauna', 'Temporarily offline for heater servicing.', 'UNAVAILABLE'),
        fac('fa1-7', 'Parking', 'Basement member parking.'),
        fac('fa1-8', 'Wi-Fi', 'Member wireless access throughout the floor.'),
      ],
      photos: [
        {
          id: 'pa1-1',
          url: '/images/mock/gym-sites/floor-1.jpg',
          caption: 'Strength floor',
        },
        {
          id: 'pa1-2',
          url: '/images/mock/gym-sites/floor-2.jpg',
          caption: 'Cardio & conditioning zone',
        },
      ],
      updatedAt: isoDayOffset(now, -5),
    },
    {
      id: 'branch-a-kazanchis',
      gymId,
      name: 'Kazanchis Branch',
      description:
        'Modern branch serving central business-district members with early morning classes and yoga zone.',
      address: 'Guinea Conakry Street, Kazanchis',
      locationLabel: 'Kirkos Sub-City, Addis Ababa',
      phone: '0115517740',
      email: 'kazanchis@samplegyma.example',
      status: 'ACTIVE',
      openingHours: {
        timeZone: 'Africa/Addis_Ababa',
        weekly: {
          mon: [{ open: '06:30', close: '21:30' }],
          tue: [{ open: '06:30', close: '21:30' }],
          wed: [{ open: '06:30', close: '21:30' }],
          thu: [{ open: '06:30', close: '21:30' }],
          fri: [{ open: '06:30', close: '21:30' }],
          sat: [{ open: '08:00', close: '19:00' }],
          sun: [],
        },
      },
      facilities: [
        fac('fa2-1', 'Weight training area', 'Dumbbells, benches, and selectorized machines.'),
        fac('fa2-2', 'Cardio area', 'Treadmills and upright bikes.'),
        fac('fa2-3', 'Yoga area', 'Quiet mat area for stretching and yoga.'),
        fac('fa2-4', 'Shower and changing rooms', 'Clean changing suites with hot showers.'),
        fac('fa2-5', 'Lounge or relaxation area', 'Hydration bar and cooldown seating.'),
      ],
      photos: [
        {
          id: 'pa2-1',
          url: '/images/mock/gym-sites/floor-3.jpg',
          caption: 'Studio & floor overview',
        },
      ],
      updatedAt: isoDayOffset(now, -9),
    },
  ];
}

export function getOrSeedMockBranches(gymId: string, now: Date): ManagerBranchRecord[] {
  const existing = branchesStore.get(gymId);
  if (existing) return existing;
  const seeded = seedBranches(gymId, now);
  branchesStore.set(gymId, seeded);
  return seeded;
}

export function saveMockBranches(gymId: string, list: ManagerBranchRecord[]): void {
  branchesStore.set(gymId, list);
}

export function resetMockManagerBranchesForTest(): void {
  branchesStore.clear();
}

export function createMockManagerBranchesData(
  options: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): ManagerBranchesData {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondaryGym = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondaryGym ? 'Sample Gym B' : 'Sample Gym A');

  const branches = getOrSeedMockBranches(gymId, now).map((branch) => ({
    ...branch,
    openingHours: {
      timeZone: branch.openingHours.timeZone,
      weekly: { ...branch.openingHours.weekly },
    },
    facilities: branch.facilities.map((item) => ({ ...item })),
    photos: branch.photos.map((photo) => ({ ...photo })),
  }));

  return {
    gym: { id: gymId, name: gymName },
    branches,
    packageLimit: getPackageLimitForGym(gymId, branches.length),
    facilityPresets: REUSABLE_FACILITY_PRESETS,
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
