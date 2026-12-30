import { randomUUID } from 'node:crypto';
import type { GymSite, SiteTemplateId } from '@/features/gym-site/types';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  buildSiteFromWebsiteConfig,
  hasWebsiteValidationErrors,
  validateWebsiteConfig,
} from '../lib/manager-website-rules';
import {
  createMockManagerWebsiteData,
  getMockPreviewDraft,
  saveMockManagerWebsiteConfig,
  saveMockPreviewDraft,
} from '../mocks/manager-website.mock';
import type {
  CreatePreviewDraftResult,
  ManagerWebsiteConfig,
  ManagerWebsiteData,
  SaveWebsiteResult,
} from '../types/manager-website.types';

// Manager Gym Website data-access layer.
// Replace the mock branches below with authenticated gym-scoped backend calls
// once live website configuration & asset upload endpoints are available.

export class ManagerWebsiteUnavailableError extends Error {
  constructor(message = 'Gym website settings are not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerWebsiteUnavailableError';
  }
}

export async function getManagerWebsiteData(context: {
  gymId?: string;
  gymName?: string;
  subdomain?: string;
  referenceDate?: Date;
}): Promise<ManagerWebsiteData> {
  if (!isMockDataEnabled()) {
    throw new ManagerWebsiteUnavailableError();
  }

  const data = await createMockManagerWebsiteData(context);
  if (!data) {
    throw new ManagerWebsiteUnavailableError(
      'This gym does not have an active public website available for configuration.'
    );
  }
  return data;
}

export async function saveManagerWebsite(
  context: {
    gymId?: string;
    gymName?: string;
    subdomain?: string;
    referenceDate?: Date;
  },
  input: ManagerWebsiteConfig
): Promise<SaveWebsiteResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerWebsiteUnavailableError(
      'Saving gym website changes is not connected to a live backend API yet.'
    );
  }

  const fieldErrors = validateWebsiteConfig(input);
  if (hasWebsiteValidationErrors(fieldErrors)) {
    return {
      ok: false,
      message: 'Please fix the highlighted fields before saving changes.',
      fieldErrors,
    };
  }

  const existing = await createMockManagerWebsiteData(context);
  if (!existing) {
    return {
      ok: false,
      message: 'This gym does not have an active public website.',
    };
  }

  const normalized: ManagerWebsiteConfig = {
    ...input,
    name: input.name.trim(),
    tagline: input.tagline.trim(),
    description: input.description.trim(),
    story: input.story.trim(),
    primaryColor: input.primaryColor.trim().toLowerCase(),
    secondaryColor: input.secondaryColor.trim().toLowerCase(),
    contactPhone: input.contactPhone.trim(),
    contactEmail: input.contactEmail.trim(),
    contactAddress: input.contactAddress.trim(),
    services: input.services.map((service) => ({
      ...service,
      name: service.name.trim(),
      description: service.description.trim(),
    })),
    photos: input.photos.map((photo) => ({
      ...photo,
      alt: photo.alt.trim(),
    })),
    policies: input.policies.map((policy) => ({
      ...policy,
      title: policy.title.trim(),
      body: policy.body.trim(),
    })),
    faqs: input.faqs.map((faq) => ({
      ...faq,
      question: faq.question.trim(),
      answer: faq.answer.trim(),
    })),
  };

  saveMockManagerWebsiteConfig(existing.gym.subdomain, normalized);

  return {
    ok: true,
    config: normalized,
    savedAt: (context.referenceDate ?? new Date()).toISOString(),
    source: 'mock',
  };
}

export async function createWebsitePreviewDraft(
  context: {
    locale: string;
    gymId?: string;
    gymName?: string;
    subdomain?: string;
    referenceDate?: Date;
  },
  config: ManagerWebsiteConfig,
  options: { templateOverride?: SiteTemplateId; page?: string } = {}
): Promise<CreatePreviewDraftResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Live template preview is not connected to a backend API yet.',
    };
  }

  const data = await createMockManagerWebsiteData(context);
  if (!data) {
    return { ok: false, message: 'Unable to load gym website data for preview.' };
  }

  const draftConfig: ManagerWebsiteConfig = options.templateOverride
    ? { ...config, template: options.templateOverride }
    : config;
  const site = buildSiteFromWebsiteConfig(data.baseSite, draftConfig, data.activeBranches);
  const draftId = randomUUID();
  saveMockPreviewDraft(draftId, data.gym.id, site);

  const pageParam = options.page ? `&page=${encodeURIComponent(options.page)}` : '';
  return {
    ok: true,
    draftId,
    previewUrl: `/${context.locale}/website-preview?draft=${encodeURIComponent(draftId)}${pageParam}`,
  };
}

export function getAuthorizedPreviewDraft(
  draftId: string,
  authorizedGymId: string
): GymSite | null {
  if (!isMockDataEnabled() || !draftId) return null;
  const stored = getMockPreviewDraft(draftId);
  if (!stored || stored.gymId !== authorizedGymId) return null;
  return stored.site;
}
