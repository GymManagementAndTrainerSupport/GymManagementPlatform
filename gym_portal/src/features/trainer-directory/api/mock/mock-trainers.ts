// ⚠️ DEVELOPMENT SAMPLE DATA — not real trainers, photos of them, certifications or experience.
// Loaded only when mock data is enabled (see shared/lib/mock-data.ts), and only through
// api/trainer-directory-api.ts, until the backend exposes the public trainer directory. Gyms and
// branches come from the Explore Gyms sample data; trainers 1–7 match the trainers on the sample
// gym websites. Includes an unpublished profile and one at an inactive gym, which must never be
// returned. Delete this folder once the API is wired.
import {
  mockDirectoryGyms,
  resolveBranch,
} from '@/features/gym-directory/api/mock/mock-directory-data';
import { MAX_PAGE_SIZE, parseQuery } from '../../lib/query';
import type {
  Option,
  PublicTrainer,
  TrainerAffiliation,
  TrainerFilterOptions,
  TrainerPage,
} from '../../types';

const SPECIALTIES: Option[] = [
  { id: 'strength', name: 'Strength training' },
  { id: 'powerlifting', name: 'Powerlifting' },
  { id: 'weightlifting', name: 'Weightlifting' },
  { id: 'conditioning', name: 'Conditioning' },
  { id: 'group-classes', name: 'Group classes' },
  { id: 'mobility', name: 'Mobility' },
  { id: 'kettlebells', name: 'Kettlebells' },
  { id: 'personal-training', name: 'Personal training' },
  { id: 'physiotherapy', name: 'Physiotherapy' },
  { id: 'nutrition', name: 'Nutrition coaching' },
];
const specialtyName = new Map(SPECIALTIES.map((s) => [s.id, s.name]));

type Seed = {
  n: number;
  id: string;
  published: boolean;
  /** Gym slug → branch ids at that gym. */
  at: Record<string, string[]>;
  specialties: string[];
  bio: string | null;
  certifications?: string[];
  years?: number;
  languages?: string[];
  photo?: string;
};

const seeds: Seed[] = [
  {
    n: 1,
    id: 't-a1',
    published: true,
    at: { 'sample-gym-a': ['a-1'] },
    specialties: ['strength', 'powerlifting'],
    bio: 'Sample bio: coaches beginners through their first barbell programme.',
    certifications: ['Sample certification: strength coaching', 'Sample certification: first aid'],
    years: 8,
    languages: ['Amharic', 'English'],
    photo: 'athlete.jpg',
  },
  {
    n: 2,
    id: 't-a2',
    published: true,
    at: { 'sample-gym-a': ['a-1', 'a-2'] },
    specialties: ['conditioning', 'group-classes'],
    bio: 'Sample bio: runs the group conditioning classes at both branches.',
    years: 5,
    languages: ['Amharic'],
  },
  {
    n: 3,
    id: 't-a3',
    published: true,
    at: { 'sample-gym-a': ['a-2'] },
    specialties: ['mobility'],
    bio: null,
    languages: ['English'],
  },
  {
    n: 4,
    id: 't-b1',
    published: true,
    at: { 'sample-gym-b': ['b-1'] },
    specialties: ['weightlifting'],
    bio: 'Sample bio: focuses on lifting technique and safe progression.',
    certifications: ['Sample certification: weightlifting coach'],
    years: 11,
    languages: ['Amharic', 'English', 'Afaan Oromo'],
    photo: 'overhead-press.jpg',
  },
  {
    n: 5,
    id: 't-b2',
    published: true,
    at: { 'sample-gym-b': ['b-1'] },
    specialties: ['kettlebells', 'conditioning'],
    bio: 'Sample bio: leads the morning conditioning sessions.',
    years: 3,
    languages: ['Amharic'],
  },
  {
    n: 6,
    id: 't-c1',
    published: true,
    at: { 'sample-gym-c': ['c-1'] },
    specialties: ['personal-training', 'physiotherapy'],
    bio: 'Sample bio: works one to one and in small groups.',
    certifications: [
      'Sample certification: physiotherapy',
      'Sample certification: personal training',
      'Sample certification: nutrition basics',
    ],
    years: 9,
    languages: ['English', 'Amharic'],
    photo: 'coaching.jpg',
  },
  {
    n: 7,
    id: 't-c2',
    published: true,
    at: { 'sample-gym-c': ['c-1', 'c-3'] },
    specialties: ['group-classes'],
    bio: null,
  },
  {
    n: 8,
    id: 't-e1',
    published: true,
    at: { 'sample-gym-e': ['e-1'] },
    specialties: ['group-classes', 'nutrition'],
    bio: 'Sample bio: combines classes with simple nutrition guidance.',
    years: 6,
    languages: ['Amharic', 'Tigrinya'],
  },
  {
    n: 9,
    id: 't-f1',
    published: true,
    at: { 'sample-gym-f': ['f-1'] },
    specialties: ['personal-training', 'strength'],
    bio: 'Sample bio: one-to-one strength sessions, mornings and evenings.',
    certifications: ['Sample certification: personal training'],
    years: 4,
    languages: ['English'],
  },
  {
    n: 10,
    id: 't-ik1',
    published: true,
    at: { 'sample-gym-i': ['i-1'], 'sample-gym-k': ['k-1'] },
    specialties: ['strength', 'conditioning'],
    bio: 'Sample bio: trains members at two different gyms.',
    years: 7,
    languages: ['Amharic', 'English'],
  },
  {
    n: 11,
    id: 't-k1',
    published: true,
    at: { 'sample-gym-k': ['k-1'] },
    specialties: ['kettlebells', 'mobility'],
    bio: 'Sample bio: functional training and mobility work.',
    languages: ['Amharic'],
  },
  {
    n: 12,
    id: 't-m1',
    published: true,
    at: { 'sample-gym-m': ['m-2'] },
    specialties: ['powerlifting'],
    bio: 'Sample bio: competition-style powerlifting coaching.',
    certifications: ['Sample certification: powerlifting coach'],
    years: 12,
    languages: ['Amharic', 'English'],
  },
  {
    n: 13,
    id: 't-n1',
    published: true,
    at: { 'sample-gym-n': ['n-1'] },
    specialties: ['physiotherapy', 'mobility'],
    bio: 'Sample bio: injury recovery and safe return to training.',
    years: 10,
    languages: ['Amharic', 'Afaan Oromo'],
  },
  {
    n: 14,
    id: 't-g1',
    published: true,
    at: { 'sample-gym-g': ['g-1'] },
    specialties: ['physiotherapy'],
    bio: null,
    certifications: ['Sample certification: sports massage'],
  },
  {
    n: 15,
    id: 't-j1',
    published: true,
    at: { 'sample-gym-j': ['j-1'] },
    specialties: ['weightlifting', 'strength'],
    bio: 'Sample bio: barbell technique for all levels.',
    years: 2,
    languages: ['English'],
  },
  {
    n: 16,
    id: 't-d1',
    published: true,
    at: { 'sample-gym-d': ['d-1'] },
    specialties: ['personal-training'],
    bio: null,
  },
  // Must never appear: hidden by the manager, and at an inactive gym.
  {
    n: 17,
    id: 't-a9',
    published: false,
    at: { 'sample-gym-a': ['a-1'] },
    specialties: ['strength'],
    bio: 'Sample bio: unpublished profile.',
  },
  {
    n: 18,
    id: 't-z1',
    published: true,
    at: { 'sample-gym-z': ['z-1'] },
    specialties: ['strength'],
    bio: 'Sample bio: trainer at an inactive gym.',
  },
];

const gymBySlug = new Map(mockDirectoryGyms.map((entry) => [entry.gym.slug, entry]));

function affiliations(seed: Seed): TrainerAffiliation[] {
  return Object.entries(seed.at).flatMap(([slug, branchIds]) => {
    const entry = gymBySlug.get(slug);
    if (!entry || !entry.gym.isActive) return [];
    const branches = entry.branches
      .filter((b) => branchIds.includes(b.id))
      .map(resolveBranch)
      .map((b) => ({ id: b.id, name: b.name, city: b.city.name, area: b.area?.name ?? null }));
    return [{ gym: { id: entry.gym.id, slug, name: entry.gym.name }, branches }];
  });
}

/** Public, published trainers of active gyms; everything else stays out of the directory. */
function publicTrainers(): PublicTrainer[] {
  return seeds
    .filter((seed) => seed.published)
    .map((seed) => ({ seed, affiliations: affiliations(seed) }))
    .filter(({ affiliations }) => affiliations.length > 0)
    .map(({ seed, affiliations }) => ({
      id: seed.id,
      slug: `sample-trainer-${seed.n}`,
      name: `Sample Trainer ${seed.n}`,
      photo: seed.photo
        ? {
            url: `/images/mock/gym-sites/${seed.photo}`,
            alt: `Sample photo for Sample Trainer ${seed.n}`,
          }
        : null,
      bio: seed.bio,
      specialties: seed.specialties.map((id) => specialtyName.get(id) ?? id),
      certifications: seed.certifications ?? [],
      yearsOfExperience: seed.years ?? null,
      languages: seed.languages ?? [],
      affiliations,
    }));
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockFetchTrainerFilters(): Promise<TrainerFilterOptions> {
  await delay(120);
  const trainers = publicTrainers();
  const used = new Set(trainers.flatMap((t) => t.specialties));
  const cities = new Map<string, string>();
  const gyms = new Map<string, string>();
  for (const trainer of trainers) {
    for (const { gym, branches } of trainer.affiliations) {
      gyms.set(gym.slug, gym.name);
      for (const branch of branches)
        cities.set(branch.city.toLowerCase().replace(/\s+/g, '-'), branch.city);
    }
  }
  const sorted = (map: Map<string, string>) =>
    [...map].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  return {
    specialties: SPECIALTIES.filter((s) => used.has(s.name)),
    cities: sorted(cities),
    gyms: sorted(gyms),
  };
}

/** Same input as `GET /public/trainers`: the request's URL search params. */
export async function mockSearchTrainers(params: URLSearchParams): Promise<TrainerPage> {
  await delay(300);
  const query = parseQuery(params);
  const pageSize = Math.min(Number(params.get('pageSize')) || 12, MAX_PAGE_SIZE);
  const text = query.q.toLowerCase();
  const specialty = query.specialty ? specialtyName.get(query.specialty) : null;
  const citySlug = (city: string) => city.toLowerCase().replace(/\s+/g, '-');

  const matches = publicTrainers()
    .filter((t) => !text || t.name.toLowerCase().includes(text))
    .filter(
      (t) =>
        !query.specialty || (specialty !== undefined && t.specialties.includes(specialty ?? ''))
    )
    .filter(
      (t) =>
        !query.city ||
        t.affiliations.some((a) => a.branches.some((b) => citySlug(b.city) === query.city))
    )
    .filter((t) => !query.gym || t.affiliations.some((a) => a.gym.slug === query.gym))
    // The gym being filtered on is shown first on the card.
    .map((t) =>
      query.gym
        ? {
            ...t,
            affiliations: [...t.affiliations].sort((a) => (a.gym.slug === query.gym ? -1 : 1)),
          }
        : t
    )
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const start = (query.page - 1) * pageSize;
  return {
    items: matches.slice(start, start + pageSize),
    total: matches.length,
    page: query.page,
    pageSize,
  };
}

/** Same as `GET /public/trainers/{slug}`: null for unknown, hidden or inactive-gym profiles. */
export async function mockGetTrainer(slug: string): Promise<PublicTrainer | null> {
  await delay(150);
  return publicTrainers().find((trainer) => trainer.slug === slug) ?? null;
}
