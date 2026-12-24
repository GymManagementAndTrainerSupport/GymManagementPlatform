// ⚠️ DEVELOPMENT SAMPLE DATA — not real gyms, branches, hours or prices.
// Loaded only when mock data is enabled (see shared/lib/mock-data.ts), and only through
// api/directory-api.ts, until the backend exposes the Directory endpoints. Gym names start with
// "Sample" so they can't pass for real data. The city and sub-cities are real (the platform serves
// Addis Ababa), but branch positions are placeholders spread over the city so the map can be
// exercised: they are not where any real gym is. Delete this folder once the API is wired.
import type {
  DirectoryBranch,
  DirectoryFilterOptions,
  DirectoryGym,
  MembershipPlan,
  OpeningHours,
} from '../../types';

const SUB_CITIES = [
  'Addis Ketema',
  'Akaky Kaliti',
  'Arada',
  'Bole',
  'Gullele',
  'Kirkos',
  'Kolfe Keranio',
  'Lemi Kura',
  'Lideta',
  'Nifas Silk-Lafto',
  'Yeka',
] as const;
type SubCity = (typeof SUB_CITIES)[number];
const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');

export const mockFilterOptions: DirectoryFilterOptions = {
  currency: 'ETB',
  cities: [
    {
      id: 'addis-ababa',
      name: 'Addis Ababa',
      areas: SUB_CITIES.map((name) => ({ id: slug(name), name })),
    },
  ],
  muscleGroups: [
    { id: 'chest', name: 'Chest' },
    { id: 'back', name: 'Back' },
    { id: 'shoulders', name: 'Shoulders' },
    { id: 'arms', name: 'Arms' },
    { id: 'legs', name: 'Legs' },
    { id: 'glutes', name: 'Glutes' },
    { id: 'core', name: 'Core' },
  ],
  equipment: [
    { id: 'dumbbells', name: 'Dumbbells', muscleGroupIds: ['chest', 'back', 'shoulders', 'arms'] },
    {
      id: 'barbell-racks',
      name: 'Barbells and racks',
      muscleGroupIds: ['legs', 'back', 'chest', 'glutes'],
    },
    {
      id: 'cable-machines',
      name: 'Cable machines',
      muscleGroupIds: ['back', 'chest', 'arms', 'shoulders'],
    },
    { id: 'leg-press', name: 'Leg press', muscleGroupIds: ['legs', 'glutes'] },
    { id: 'kettlebells', name: 'Kettlebells', muscleGroupIds: ['glutes', 'core', 'shoulders'] },
    { id: 'treadmills', name: 'Treadmills', muscleGroupIds: [] },
    { id: 'rowing-machines', name: 'Rowing machines', muscleGroupIds: ['back', 'core'] },
    { id: 'pull-up-bars', name: 'Pull-up bars', muscleGroupIds: ['back', 'arms', 'core'] },
  ],
  services: [
    { id: 'personal-training', name: 'Personal training' },
    { id: 'group-classes', name: 'Group classes' },
    { id: 'nutrition-guidance', name: 'Nutrition guidance' },
    { id: 'sauna', name: 'Sauna' },
    { id: 'physiotherapy', name: 'Physiotherapy' },
  ],
};

const TZ = 'Africa/Addis_Ababa';
const day = (open: string, close: string) => [{ open, close }];
const week = (
  weekday: ReturnType<typeof day>,
  sat: ReturnType<typeof day> | [],
  sun: ReturnType<typeof day> | []
): OpeningHours => ({
  timeZone: TZ,
  weekly: { mon: weekday, tue: weekday, wed: weekday, thu: weekday, fri: weekday, sat, sun },
});
const standard = week(day('06:00', '22:00'), day('07:00', '20:00'), day('08:00', '14:00'));
const lateNight = week(day('05:00', '01:00'), day('06:00', '23:00'), []);
const allDay = week(day('00:00', '00:00'), day('00:00', '00:00'), day('00:00', '00:00'));
const splitShift: OpeningHours = {
  timeZone: TZ,
  weekly: {
    ...week([], day('08:00', '13:00'), []).weekly,
    ...Object.fromEntries(
      (['mon', 'tue', 'wed', 'thu', 'fri'] as const).map((d) => [
        d,
        [
          { open: '06:00', close: '10:00' },
          { open: '16:00', close: '21:00' },
        ],
      ])
    ),
  },
};

type BranchSeed = Omit<DirectoryBranch, 'city' | 'area' | 'distanceKm' | 'openNow'> & {
  subCity: SubCity;
};
export type MockGym = { gym: DirectoryGym; branches: BranchSeed[]; plans: MembershipPlan[] };

const covers = [
  '/images/mock/gyms/mock-gym-1.jpg',
  '/images/mock/gyms/mock-gym-2.jpg',
  '/images/mock/gyms/mock-gym-3.jpg',
];

let planCount = 0;
const plan = (
  name: string,
  price: number,
  period: MembershipPlan['period'],
  branchIds: string[] | 'all'
): MembershipPlan => ({
  id: `mock-plan-${++planCount}`,
  name,
  price,
  currency: 'ETB',
  period,
  validAtAllBranches: branchIds === 'all',
  branchIds: branchIds === 'all' ? [] : branchIds,
});

const gym = (
  letter: string,
  cover: number | null,
  description: string | null,
  branches: BranchSeed[],
  plans: MembershipPlan[],
  isActive = true
): MockGym => ({
  gym: {
    id: `mock-dir-gym-${letter.toLowerCase()}`,
    slug: `sample-gym-${letter.toLowerCase()}`,
    name: `Sample Gym ${letter}`,
    isActive,
    description,
    coverImage:
      cover === null ? null : { url: covers[cover], alt: `Sample photo for Sample Gym ${letter}` },
    branchCount: branches.length,
  },
  branches,
  plans,
});

const branch = (
  id: string,
  name: string,
  subCity: SubCity,
  coordinates: [number, number] | null,
  openingHours: OpeningHours | null,
  equipment: string[],
  services: string[]
): BranchSeed => ({
  id,
  name,
  subCity,
  address: null,
  coordinates: coordinates && { lat: coordinates[0], lng: coordinates[1] },
  openingHours,
  equipment,
  services,
});

const all = [
  'dumbbells',
  'barbell-racks',
  'cable-machines',
  'leg-press',
  'kettlebells',
  'treadmills',
  'rowing-machines',
  'pull-up-bars',
];

export const mockDirectoryGyms: MockGym[] = [
  gym(
    'A',
    0,
    'Sample description: a strength-focused gym with a large free-weight floor.',
    [
      branch('a-1', 'Main branch', 'Kirkos', [9.012, 38.761], standard, all, [
        'personal-training',
        'group-classes',
      ]),
      branch(
        'a-2',
        'East branch',
        'Bole',
        [8.996, 38.795],
        lateNight,
        ['dumbbells', 'treadmills', 'cable-machines'],
        ['group-classes']
      ),
    ],
    [
      plan('Monthly', 1500, 'month', 'all'),
      plan('Annual', 15000, 'year', 'all'),
      plan('East branch monthly', 1100, 'month', ['a-2']),
    ]
  ),
  gym(
    'B',
    1,
    'Sample description: weightlifting and conditioning.',
    [
      branch(
        'b-1',
        'Only branch',
        'Lideta',
        [9.006, 38.737],
        splitShift,
        ['barbell-racks', 'kettlebells', 'pull-up-bars', 'rowing-machines'],
        ['personal-training']
      ),
    ],
    [plan('Monthly', 2200, 'month', 'all'), plan('Quarterly', 6000, 'quarter', 'all')]
  ),
  gym(
    'C',
    2,
    null,
    [
      branch('c-1', 'Central', 'Kirkos', [9.006, 38.768], allDay, all, [
        'sauna',
        'personal-training',
        'physiotherapy',
      ]),
      branch('c-2', 'North', 'Arada', null, standard, ['dumbbells', 'treadmills'], []),
      branch(
        'c-3',
        'South',
        'Akaky Kaliti',
        [8.893, 38.781],
        null,
        ['dumbbells', 'leg-press'],
        ['group-classes']
      ),
    ],
    [
      plan('All-access monthly', 3800, 'month', 'all'),
      plan('All-access annual', 38000, 'year', 'all'),
      plan('Central only monthly', 2900, 'month', ['c-1']),
    ]
  ),
  gym(
    'D',
    null,
    'Sample description: a small neighbourhood gym.',
    [
      branch(
        'd-1',
        'Only branch',
        'Yeka',
        [9.031, 38.802],
        null,
        ['dumbbells', 'treadmills', 'pull-up-bars'],
        []
      ),
    ],
    [plan('Monthly', 800, 'month', 'all')]
  ),
  gym(
    'E',
    0,
    'Sample description: group classes and personal coaching.',
    [
      branch(
        'e-1',
        'South branch',
        'Nifas Silk-Lafto',
        [8.972, 38.751],
        standard,
        ['kettlebells', 'rowing-machines', 'treadmills'],
        ['group-classes', 'nutrition-guidance']
      ),
      branch(
        'e-2',
        'North branch',
        'Gullele',
        [9.058, 38.735],
        standard,
        ['kettlebells', 'dumbbells'],
        ['group-classes']
      ),
    ],
    [plan('Classes monthly', 1800, 'month', ['e-1']), plan('Annual', 17500, 'year', 'all')]
  ),
  gym(
    'F',
    1,
    null,
    [
      branch('f-1', 'Only branch', 'Bole', [8.988, 38.812], lateNight, all, [
        'personal-training',
        'sauna',
      ]),
    ],
    [plan('Monthly', 1300, 'month', 'all'), plan('Annual', 12500, 'year', 'all')]
  ),
  gym(
    'G',
    2,
    'Sample description: recovery-focused, with physiotherapy on site.',
    [
      branch(
        'g-1',
        'Only branch',
        'Kirkos',
        [9.018, 38.754],
        splitShift,
        ['cable-machines', 'treadmills', 'rowing-machines'],
        ['physiotherapy', 'sauna']
      ),
    ],
    [plan('Monthly', 4500, 'month', 'all')]
  ),
  gym('H', null, null, [branch('h-1', 'Only branch', 'Arada', null, null, ['dumbbells'], [])], []),
  gym(
    'I',
    0,
    'Sample description: open around the clock.',
    [
      branch('i-1', 'Main', 'Yeka', [9.026, 38.83], allDay, all, ['personal-training']),
      branch('i-2', 'Express', 'Lideta', [9.0, 38.729], allDay, ['treadmills', 'dumbbells'], []),
    ],
    [
      plan('Main monthly', 2600, 'month', ['i-1']),
      plan('Express monthly', 1200, 'month', ['i-2']),
      plan('Annual (all branches)', 24000, 'year', 'all'),
    ]
  ),
  gym(
    'J',
    1,
    null,
    [
      branch(
        'j-1',
        'Only branch',
        'Kolfe Keranio',
        [9.018, 38.702],
        standard,
        ['barbell-racks', 'leg-press', 'dumbbells'],
        ['nutrition-guidance']
      ),
    ],
    [plan('Annual', 9800, 'year', 'all')]
  ),
  gym(
    'K',
    2,
    'Sample description: a functional training studio.',
    [
      branch(
        'k-1',
        'Only branch',
        'Kirkos',
        [9.009, 38.776],
        standard,
        ['kettlebells', 'pull-up-bars', 'rowing-machines'],
        ['group-classes', 'personal-training']
      ),
    ],
    [plan('Monthly', 2000, 'month', 'all'), plan('Annual', 19000, 'year', 'all')]
  ),
  gym(
    'L',
    null,
    null,
    [
      branch(
        'l-1',
        'Only branch',
        'Addis Ketema',
        [9.032, 38.725],
        lateNight,
        ['dumbbells', 'barbell-racks', 'treadmills'],
        []
      ),
    ],
    [plan('Monthly', 950, 'month', 'all')]
  ),
  gym(
    'M',
    0,
    'Sample description: two branches with different equipment.',
    [
      branch(
        'm-1',
        'West',
        'Kolfe Keranio',
        [9.012, 38.715],
        standard,
        ['dumbbells', 'treadmills'],
        ['group-classes']
      ),
      branch('m-2', 'Centre', 'Kirkos', [9.015, 38.772], standard, all, [
        'personal-training',
        'sauna',
      ]),
    ],
    [plan('West monthly', 1000, 'month', ['m-1']), plan('Centre monthly', 2400, 'month', ['m-2'])]
  ),
  gym(
    'N',
    1,
    null,
    [
      branch(
        'n-1',
        'Only branch',
        'Gullele',
        [9.052, 38.745],
        splitShift,
        ['cable-machines', 'leg-press', 'dumbbells'],
        ['physiotherapy']
      ),
    ],
    [plan('Monthly', 1700, 'month', 'all'), plan('Annual', 16000, 'year', 'all')]
  ),
  // Inactive: must never appear in public results.
  gym(
    'Z',
    2,
    'Sample description: inactive gym used to check filtering.',
    [branch('z-1', 'Only branch', 'Kirkos', [9.01, 38.765], allDay, all, ['personal-training'])],
    [plan('Monthly', 500, 'month', 'all')],
    false
  ),
];

export const resolveBranch = (
  seed: BranchSeed
): Omit<DirectoryBranch, 'distanceKm' | 'openNow'> => {
  const { subCity, ...rest } = seed;
  return {
    ...rest,
    city: { id: 'addis-ababa', name: 'Addis Ababa' },
    area: { id: slug(subCity), name: subCity },
  };
};
