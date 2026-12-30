// ⚠️ DEVELOPMENT SAMPLE DATA — not real gyms, people, photos of these gyms, or contact details.
// Loaded only when mock data is enabled (see shared/lib/mock-data.ts), and only through
// api/gym-site-api.ts, until the backend exposes public gym websites. Built on the Explore Gyms
// sample data so a gym's branches, hours, equipment and plans match in both places. Trainer and
// gym names start with "Sample"; e-mail addresses use the reserved .example domain; no phone
// numbers are invented. Delete this folder once the API is wired.
import {
  mockDirectoryGyms,
  mockFilterOptions,
  resolveBranch,
  type MockGym,
} from '@/features/gym-directory/api/mock/mock-directory-data';
import type { GymSite, SiteImage, SiteTemplateId, SiteTrainer } from '../../types';

const photo = (file: string, alt: string): SiteImage => ({
  url: `/images/mock/gym-sites/${file}`,
  alt,
});

type Extras = {
  template: SiteTemplateId;
  primaryColor: string;
  secondaryColor: string;
  tagline: string | null;
  story: string | null;
  logo: SiteImage | null;
  heroImage: SiteImage | null;
  gallery: SiteImage[];
  trainers: SiteTrainer[];
  faqs: GymSite['faqs'];
  policies: GymSite['policies'];
  planDetails: Record<string, { description?: string; benefits?: string[] }>;
};

const trainer = (
  id: string,
  n: number,
  specialties: string[],
  branchIds: string[],
  bio: string | null
): SiteTrainer => ({
  id,
  name: `Sample Trainer ${n}`,
  photo: null,
  bio,
  specialties,
  branchIds,
});

const extras: Record<string, Partial<Extras>> = {
  'sample-gym-a': {
    template: 'modern',
    primaryColor: '#f97316',
    secondaryColor: '#111827',
    tagline: 'Sample tagline: serious strength training across two branches.',
    logo: { url: '/images/mock/gym-sites/logo-a.svg', alt: 'Sample Gym A logo' },
    heroImage: photo('deadlift.jpg', 'Sample photo: a lifter setting up a barbell deadlift'),
    gallery: [
      photo('floor-1.jpg', 'Sample photo: the weights floor'),
      photo('dumbbells.jpg', 'Sample photo: dumbbell racks'),
      photo('squat.jpg', 'Sample photo: a squat in a power rack'),
      photo('grip.jpg', 'Sample photo: chalked hands on a barbell'),
      photo('athlete.jpg', 'Sample photo: an athlete between sets'),
      photo('floor-3.jpg', 'Sample photo: cardio and machine area'),
    ],
    trainers: [
      trainer(
        't-a1',
        1,
        ['Strength training', 'Powerlifting'],
        ['a-1'],
        'Sample bio: coaches beginners through their first barbell programme.'
      ),
      trainer(
        't-a2',
        2,
        ['Conditioning', 'Group classes'],
        ['a-1', 'a-2'],
        'Sample bio: runs the group conditioning classes at both branches.'
      ),
      trainer('t-a3', 3, ['Mobility'], ['a-2'], null),
    ],
    faqs: [
      {
        id: 'fa-1',
        question: 'Sample question: can I train at both branches?',
        answer:
          'Sample answer: plans marked "All branches" work at both; branch plans only at their branch.',
      },
      {
        id: 'fa-2',
        question: 'Sample question: do you offer a trial session?',
        answer: 'Sample answer: send a join inquiry and the team will reply with the options.',
      },
    ],
    planDetails: {
      Monthly: {
        benefits: ['Sample benefit: full gym access', 'Sample benefit: free induction session'],
      },
      Annual: {
        description: 'Sample description: the monthly plan paid once a year.',
        benefits: ['Sample benefit: full gym access'],
      },
    },
  },
  'sample-gym-b': {
    template: 'classic',
    primaryColor: '#1d4ed8',
    secondaryColor: '#f59e0b',
    tagline: 'Sample tagline: a dependable neighbourhood training club.',
    story:
      'Sample story: written by the gym in its own words. Explains how the club started, who trains there and what members can expect on their first visit.',
    heroImage: photo('floor-2.jpg', 'Sample photo: a bright training floor'),
    gallery: [
      photo('floor-2.jpg', 'Sample photo: a bright training floor'),
      photo('group-session.jpg', 'Sample photo: a group class'),
      photo('dumbbells.jpg', 'Sample photo: dumbbell racks'),
      photo('overhead-press.jpg', 'Sample photo: an overhead press'),
    ],
    trainers: [
      trainer(
        't-b1',
        4,
        ['Weightlifting', 'Technique'],
        ['b-1'],
        'Sample bio: focuses on lifting technique and safe progression.'
      ),
      trainer(
        't-b2',
        5,
        ['Kettlebells', 'Rowing'],
        ['b-1'],
        'Sample bio: leads the morning conditioning sessions.'
      ),
    ],
    faqs: [
      {
        id: 'fb-1',
        question: 'Sample question: what are the opening hours?',
        answer:
          'Sample answer: see the opening hours on this page; they come from the branch settings.',
      },
      {
        id: 'fb-2',
        question: 'Sample question: is there parking?',
        answer: 'Sample answer: a short answer written by the gym.',
      },
      {
        id: 'fb-3',
        question: 'Sample question: can I pause my membership?',
        answer: 'Sample answer: ask at the front desk; pausing is described in the policies below.',
      },
    ],
    policies: [
      {
        id: 'pb-1',
        title: 'Sample policy: membership pauses',
        body: 'Sample text: the gym describes when and how a membership can be paused.',
      },
      {
        id: 'pb-2',
        title: 'Sample policy: gym etiquette',
        body: 'Sample text: re-rack weights, wipe equipment, respect other members.',
      },
    ],
    planDetails: {
      Monthly: {
        benefits: ['Sample benefit: open-gym access', 'Sample benefit: one technique session'],
      },
      Quarterly: { description: 'Sample description: three months paid together.' },
    },
  },
  'sample-gym-c': {
    template: 'boutique',
    primaryColor: '#8a5a44',
    secondaryColor: '#e7d7c9',
    tagline: 'Sample tagline: calm, considered training.',
    story:
      'Sample story: a short philosophy written by the studio. Small groups, coached sessions and time to recover; this paragraph stands in for the text the gym publishes.',
    heroImage: photo('coaching.jpg', 'Sample photo: a coach guiding a client'),
    gallery: [
      photo('coaching.jpg', 'Sample photo: a coach guiding a client'),
      photo('athlete.jpg', 'Sample photo: an athlete between sets'),
      photo('floor-3.jpg', 'Sample photo: the studio floor'),
      photo('grip.jpg', 'Sample photo: chalked hands on a barbell'),
      photo('overhead-press.jpg', 'Sample photo: an overhead press'),
    ],
    trainers: [
      trainer(
        't-c1',
        6,
        ['Personal training', 'Physiotherapy'],
        ['c-1'],
        'Sample bio: works one to one and in small groups.'
      ),
      trainer('t-c2', 7, ['Group classes'], ['c-1', 'c-3'], null),
    ],
    faqs: [
      {
        id: 'fc-1',
        question: 'Sample question: how large are the groups?',
        answer: 'Sample answer: the studio describes its group sizes here.',
      },
    ],
    planDetails: {
      'All-access monthly': {
        benefits: ['Sample benefit: every branch', 'Sample benefit: sauna access'],
      },
    },
  },
};

const equipmentName = new Map(mockFilterOptions.equipment.map((item) => [item.id, item.name]));
const serviceName = new Map(mockFilterOptions.services.map((item) => [item.id, item.name]));
const names = (ids: string[], map: Map<string, string>) =>
  ids.map((id) => map.get(id)).filter((n): n is string => Boolean(n));

function toSite({ gym, branches, plans }: MockGym): GymSite {
  const extra = extras[gym.slug] ?? {};
  const siteBranches = branches.map((seed) => {
    const branch = resolveBranch(seed);
    return {
      id: branch.id,
      name: branch.name,
      city: branch.city.name,
      area: branch.area?.name ?? null,
      address: null,
      coordinates: branch.coordinates,
      phone: null,
      openingHours: branch.openingHours,
      equipment: names(branch.equipment, equipmentName),
      services: names(branch.services, serviceName),
    };
  });
  return {
    gym: {
      id: gym.id,
      slug: gym.slug,
      subdomain: gym.slug,
      name: gym.name,
      tagline: extra.tagline ?? null,
      description: gym.description,
      story: extra.story ?? null,
      logo: extra.logo ?? null,
      heroImage:
        extra.heroImage ??
        (gym.coverImage ? { url: gym.coverImage.url, alt: gym.coverImage.alt } : null),
    },
    website: {
      template: extra.template ?? 'modern',
      primaryColor: extra.primaryColor ?? '#334155',
      secondaryColor: extra.secondaryColor ?? '#94a3b8',
      locale: 'en',
    },
    contact: { phone: null, email: extra.template ? `info@${gym.slug}.example` : null },
    services: [...new Set(siteBranches.flatMap((branch) => branch.services))],
    branches: siteBranches,
    plans: plans.map((plan) => ({
      ...plan,
      description: extra.planDetails?.[plan.name]?.description ?? null,
      benefits: extra.planDetails?.[plan.name]?.benefits ?? [],
    })),
    trainers: extra.trainers ?? [],
    gallery: extra.gallery ?? [],
    faqs: extra.faqs ?? [],
    policies: extra.policies ?? [],
  };
}

export interface GymSiteMockOverride {
  template?: SiteTemplateId;
  primaryColor?: string;
  secondaryColor?: string;
  name?: string;
  tagline?: string | null;
  description?: string | null;
  story?: string | null;
  logo?: SiteImage | null;
  contact?: { phone: string | null; email: string | null; address?: string | null };
  services?: string[];
  gallery?: SiteImage[];
  faqs?: GymSite['faqs'];
  policies?: GymSite['policies'];
}

interface StoredPreviewDraft {
  gymId: string;
  site: GymSite;
  expiresAt: number;
}

const PREVIEW_DRAFT_TTL_MS = 30 * 60 * 1000;

/** Template & website overrides saved during development, kept across reloads on globalThis. */
const siteOverridesStore: Map<string, GymSiteMockOverride> = ((
  globalThis as { __mockGymSiteOverrides?: Map<string, GymSiteMockOverride> }
).__mockGymSiteOverrides ??= new Map());

const previewDraftsStore: Map<string, StoredPreviewDraft> = ((
  globalThis as { __mockGymSitePreviewDrafts?: Map<string, StoredPreviewDraft> }
).__mockGymSitePreviewDrafts ??= new Map());

function applySiteOverride(site: GymSite, override: GymSiteMockOverride | undefined): GymSite {
  if (!override) return site;
  return {
    ...site,
    gym: {
      ...site.gym,
      name: override.name ?? site.gym.name,
      tagline: override.tagline !== undefined ? override.tagline : site.gym.tagline,
      description: override.description !== undefined ? override.description : site.gym.description,
      story: override.story !== undefined ? override.story : site.gym.story,
      logo: override.logo !== undefined ? override.logo : site.gym.logo,
    },
    website: {
      ...site.website,
      template: override.template ?? site.website.template,
      primaryColor: override.primaryColor ?? site.website.primaryColor,
      secondaryColor: override.secondaryColor ?? site.website.secondaryColor,
    },
    contact: override.contact ? { ...site.contact, ...override.contact } : site.contact,
    services: override.services ?? site.services,
    gallery: override.gallery ?? site.gallery,
    faqs: override.faqs ?? site.faqs,
    policies: override.policies ?? site.policies,
  };
}

export async function mockGetGymSite(subdomain: string): Promise<GymSite | null> {
  const found = mockDirectoryGyms.find(({ gym }) => gym.slug === subdomain);
  // Inactive gyms have no public website.
  if (!found || !found.gym.isActive) return null;
  const site = toSite(found);
  return applySiteOverride(site, siteOverridesStore.get(subdomain));
}

export async function mockSaveTemplate(subdomain: string, template: SiteTemplateId): Promise<void> {
  const existing = siteOverridesStore.get(subdomain) ?? {};
  siteOverridesStore.set(subdomain, { ...existing, template });
}

export function saveMockGymSiteOverride(subdomain: string, override: GymSiteMockOverride): void {
  const existing = siteOverridesStore.get(subdomain) ?? {};
  siteOverridesStore.set(subdomain, { ...existing, ...override });
}

export function saveMockPreviewDraft(draftId: string, gymId: string, site: GymSite): void {
  const now = Date.now();
  for (const [key, entry] of previewDraftsStore.entries()) {
    if (entry.expiresAt <= now) previewDraftsStore.delete(key);
  }
  previewDraftsStore.set(draftId, {
    gymId,
    site,
    expiresAt: now + PREVIEW_DRAFT_TTL_MS,
  });
}

export function getMockPreviewDraft(draftId: string): { gymId: string; site: GymSite } | null {
  const entry = previewDraftsStore.get(draftId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    previewDraftsStore.delete(draftId);
    return null;
  }
  return { gymId: entry.gymId, site: entry.site };
}

export function resetMockGymSiteOverridesForTest(): void {
  siteOverridesStore.clear();
  previewDraftsStore.clear();
}

export async function mockSubmitInquiry(subdomain: string, inquiry: unknown): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  console.info(`[mock] join inquiry for ${subdomain}`, inquiry);
}
