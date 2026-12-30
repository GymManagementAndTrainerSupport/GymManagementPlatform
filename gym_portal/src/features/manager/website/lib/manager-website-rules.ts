import { adjustForContrast, contrastRatio, readableOn } from '@/features/gym-site/lib/theme';
import { isSiteTemplateId, type GymSite, type SiteBranch } from '@/features/gym-site/types';
import type {
  BrandingContrastReport,
  ContrastCheckResult,
  ManagerWebsiteConfig,
  WebsiteBranchSummary,
  WebsiteValidationErrors,
} from '../types/manager-website.types';

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidHexColor(value: string): boolean {
  return HEX_PATTERN.test(value.trim());
}

export function normalizeHexInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('#') ? trimmed.toLowerCase() : `#${trimmed.toLowerCase()}`;
}

function evaluatePair(foreground: string, background: string): ContrastCheckResult {
  const safeFg = isValidHexColor(foreground) ? foreground : '#334155';
  const safeBg = isValidHexColor(background) ? background : '#ffffff';
  const ratio = Math.round(contrastRatio(safeFg, safeBg) * 100) / 100;
  const passesAA = ratio >= 4.5;
  const passesLargeAA = ratio >= 3;
  return {
    ratio,
    passesAA,
    passesLargeAA,
    level: passesAA ? 'good' : passesLargeAA ? 'warn' : 'poor',
    recommendedText: readableOn(safeFg),
    adjustedForLight: adjustForContrast(safeFg, '#ffffff'),
    adjustedForDark: adjustForContrast(safeFg, '#0b0b0b'),
  };
}

/**
 * Checks brand colors for WCAG AA contrast so the manager gets immediate feedback
 * before publishing (FR-GYM-05).
 */
export function evaluateBrandingContrast(
  primaryColor: string,
  secondaryColor: string
): BrandingContrastReport {
  const primaryOnLight = evaluatePair(primaryColor, '#ffffff');
  const primaryOnDark = evaluatePair(primaryColor, '#0b0b0b');
  const secondaryOnLight = evaluatePair(secondaryColor, '#ffffff');
  const primaryVsSecondary = evaluatePair(primaryColor, secondaryColor);

  const hasWarning =
    !primaryOnLight.passesAA || !primaryOnDark.passesAA || !primaryVsSecondary.passesLargeAA;

  return {
    primaryOnLight,
    primaryOnDark,
    primaryVsSecondary,
    secondaryOnLight,
    hasWarning,
  };
}

export function validateWebsiteConfig(config: ManagerWebsiteConfig): WebsiteValidationErrors {
  const errors: WebsiteValidationErrors = {};

  if (!isSiteTemplateId(config.template)) {
    errors.name = 'Select a valid website template.';
  }

  if (!config.name.trim()) {
    errors.name = 'Gym name is required.';
  } else if (config.name.trim().length > 80) {
    errors.name = 'Gym name must be 80 characters or fewer.';
  }

  if (!config.description.trim()) {
    errors.description = 'A short gym description is required for the public website.';
  } else if (config.description.trim().length > 600) {
    errors.description = 'Description must be 600 characters or fewer.';
  }

  if (config.contactEmail.trim() && !EMAIL_PATTERN.test(config.contactEmail.trim())) {
    errors.contactEmail = 'Enter a valid email address.';
  }

  if (!isValidHexColor(config.primaryColor)) {
    errors.primaryColor = 'Use a 6-digit HEX color (e.g. #f97316).';
  }

  if (!isValidHexColor(config.secondaryColor)) {
    errors.secondaryColor = 'Use a 6-digit HEX color (e.g. #111827).';
  }

  if (config.services.some((service) => !service.name.trim())) {
    errors.services = 'Every service must have a name.';
  }

  if (config.photos.some((photo) => !photo.url.trim())) {
    errors.photos = 'Every gallery photo must include a valid image.';
  }

  if (config.policies.some((policy) => !policy.title.trim() || !policy.body.trim())) {
    errors.policies = 'Every policy must include both a title and policy details.';
  }

  if (config.faqs.some((faq) => !faq.question.trim() || !faq.answer.trim())) {
    errors.faqs = 'Every FAQ must include both a question and an answer.';
  }

  return errors;
}

export function hasWebsiteValidationErrors(errors: WebsiteValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function moveArrayItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function areWebsiteConfigsEqual(a: ManagerWebsiteConfig, b: ManagerWebsiteConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Merges a manager's website configuration draft and active branch summaries onto the
 * public GymSite shape so the actual templates render unsaved changes without exposing
 * any private member, staff, or payment data.
 */
export function buildSiteFromWebsiteConfig(
  baseSite: GymSite,
  config: ManagerWebsiteConfig,
  activeBranches: WebsiteBranchSummary[]
): GymSite {
  const mappedBranches: SiteBranch[] =
    activeBranches.length > 0
      ? activeBranches.map((branch, index) => {
          const matchingBase = baseSite.branches[index];
          return {
            id: branch.id,
            name: branch.name,
            city: matchingBase?.city ?? 'Addis Ababa',
            area: branch.locationLabel || matchingBase?.area || null,
            address: branch.address || null,
            coordinates: matchingBase?.coordinates ?? null,
            phone: branch.phone || null,
            openingHours: branch.openingHours,
            equipment: matchingBase?.equipment ?? [],
            services: branch.facilities,
          };
        })
      : baseSite.branches;

  return {
    ...baseSite,
    gym: {
      ...baseSite.gym,
      name: config.name.trim() || baseSite.gym.name,
      tagline: config.tagline.trim() || null,
      description: config.description.trim() || null,
      story: config.story.trim() || null,
      logo: config.logo,
    },
    website: {
      ...baseSite.website,
      template: config.template,
      primaryColor: isValidHexColor(config.primaryColor)
        ? config.primaryColor.toLowerCase()
        : baseSite.website.primaryColor,
      secondaryColor: isValidHexColor(config.secondaryColor)
        ? config.secondaryColor.toLowerCase()
        : baseSite.website.secondaryColor,
    },
    contact: {
      phone: config.contactPhone.trim() || null,
      email: config.contactEmail.trim() || null,
      address: config.contactAddress.trim() || null,
    },
    services: config.services
      .map((service) => service.name.trim())
      .filter((name) => name.length > 0),
    branches: mappedBranches,
    gallery: config.photos
      .filter((photo) => photo.url.trim().length > 0)
      .map((photo) => ({
        url: photo.url,
        alt: photo.alt.trim() || `${config.name.trim() || baseSite.gym.name} photo`,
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
}
