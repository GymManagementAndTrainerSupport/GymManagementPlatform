// Development mock data bridge for Manager Gym Website.
// Reuses mockGetGymSite overrides and reads active branches from the Branches & Facilities store
// so edits remain synchronized without duplicating branch management.
import {
  getMockPreviewDraft,
  mockGetGymSite,
  saveMockGymSiteOverride,
  saveMockPreviewDraft,
  type GymSiteMockOverride,
} from '@/features/gym-site/api/mock/mock-gym-sites';
import { siteUrl } from '@/features/gym-site/lib/host';
import { getOrSeedMockBranches } from '@/features/manager/branches/mocks/manager-branches.mock';
import type {
  ManagerWebsiteConfig,
  ManagerWebsiteData,
  WebsiteBranchSummary,
  WebsiteServiceItem,
} from '../types/manager-website.types';

const serviceDescriptionsStore: Map<string, WebsiteServiceItem[]> = ((
  globalThis as { __mockManagerWebsiteServices?: Map<string, WebsiteServiceItem[]> }
).__mockManagerWebsiteServices ??= new Map());

function resolveSubdomain(gymId: string, provided?: string): string {
  if (provided) return provided;
  return gymId === 'mock-gym-b' ? 'sample-gym-b' : 'sample-gym-a';
}

function getActiveBranchSummaries(gymId: string, now: Date): WebsiteBranchSummary[] {
  return getOrSeedMockBranches(gymId, now)
    .filter((branch) => branch.status === 'ACTIVE')
    .map((branch) => ({
      id: branch.id,
      name: branch.name,
      address: branch.address,
      locationLabel: branch.locationLabel,
      phone: branch.phone,
      facilities: branch.facilities
        .filter((facility) => facility.status === 'AVAILABLE')
        .map((facility) => facility.name),
      openingHours: {
        timeZone: branch.openingHours.timeZone,
        weekly: { ...branch.openingHours.weekly },
      },
    }));
}

export async function createMockManagerWebsiteData(options: {
  gymId?: string;
  gymName?: string;
  subdomain?: string;
  referenceDate?: Date;
}): Promise<ManagerWebsiteData | null> {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const subdomain = resolveSubdomain(gymId, options.subdomain);

  const baseSite = await mockGetGymSite(subdomain);
  if (!baseSite) return null;

  const activeBranches = getActiveBranchSummaries(gymId, now);
  const storedServices = serviceDescriptionsStore.get(subdomain);
  const services: WebsiteServiceItem[] =
    storedServices ??
    baseSite.services.map((name, index) => ({
      id: `svc-${subdomain}-${index + 1}`,
      name,
      description: `Available for members at ${baseSite.gym.name}.`,
    }));

  const config: ManagerWebsiteConfig = {
    template: baseSite.website.template,
    name: baseSite.gym.name,
    tagline: baseSite.gym.tagline ?? '',
    description: baseSite.gym.description ?? '',
    story: baseSite.gym.story ?? '',
    logo: baseSite.gym.logo,
    primaryColor: baseSite.website.primaryColor,
    secondaryColor: baseSite.website.secondaryColor,
    contactPhone: baseSite.contact.phone ?? activeBranches[0]?.phone ?? '',
    contactEmail: baseSite.contact.email ?? '',
    contactAddress: baseSite.contact.address ?? activeBranches[0]?.address ?? '',
    services,
    photos: baseSite.gallery.map((photo, index) => ({
      id: `photo-${subdomain}-${index + 1}`,
      url: photo.url,
      alt: photo.alt,
    })),
    policies: baseSite.policies.map((policy) => ({ ...policy })),
    faqs: baseSite.faqs.map((faq) => ({ ...faq })),
  };

  return {
    gym: {
      id: gymId,
      name: options.gymName ?? baseSite.gym.name,
      subdomain,
      isActive: true,
    },
    config,
    activeBranches,
    baseSite,
    publicSiteUrl: siteUrl(subdomain),
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}

export function saveMockManagerWebsiteConfig(
  subdomain: string,
  config: ManagerWebsiteConfig
): void {
  const override: GymSiteMockOverride = {
    template: config.template,
    primaryColor: config.primaryColor.toLowerCase(),
    secondaryColor: config.secondaryColor.toLowerCase(),
    name: config.name.trim(),
    tagline: config.tagline.trim() || null,
    description: config.description.trim() || null,
    story: config.story.trim() || null,
    logo: config.logo,
    contact: {
      phone: config.contactPhone.trim() || null,
      email: config.contactEmail.trim() || null,
      address: config.contactAddress.trim() || null,
    },
    services: config.services
      .map((service) => service.name.trim())
      .filter((name) => name.length > 0),
    gallery: config.photos
      .filter((photo) => photo.url.trim().length > 0)
      .map((photo) => ({
        url: photo.url,
        alt: photo.alt.trim() || `${config.name.trim()} photo`,
      })),
    policies: config.policies
      .filter((policy) => policy.title.trim() && policy.body.trim())
      .map((policy) => ({
        id: policy.id,
        title: policy.title.trim(),
        body: policy.body.trim(),
      })),
    faqs: config.faqs
      .filter((faq) => faq.question.trim() && faq.answer.trim())
      .map((faq) => ({
        id: faq.id,
        question: faq.question.trim(),
        answer: faq.answer.trim(),
      })),
  };

  serviceDescriptionsStore.set(
    subdomain,
    config.services.map((service) => ({
      id: service.id,
      name: service.name.trim(),
      description: service.description.trim(),
    }))
  );
  saveMockGymSiteOverride(subdomain, override);
}

export { getMockPreviewDraft, saveMockPreviewDraft };

export function resetMockManagerWebsiteForTest(): void {
  serviceDescriptionsStore.clear();
}
