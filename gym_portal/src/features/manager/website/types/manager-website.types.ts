import type { OpeningHours } from '@/features/gym-directory';
import type { GymSite, SiteImage, SiteTemplateId } from '@/features/gym-site/types';

export type WebsiteEditorSection =
  'template' | 'info' | 'branding' | 'services-photos' | 'policies-faqs';

export interface WebsiteServiceItem {
  id: string;
  name: string;
  description: string;
}

export interface WebsitePhotoItem {
  id: string;
  url: string;
  alt: string;
}

export interface WebsitePolicyItem {
  id: string;
  title: string;
  body: string;
}

export interface WebsiteFaqItem {
  id: string;
  question: string;
  answer: string;
}

/**
 * Editable public website configuration managed by the Manager Portal.
 * Deliberately excludes branches/opening hours (managed in Branches & Facilities)
 * and any private member, staff, or payment data.
 */
export interface ManagerWebsiteConfig {
  template: SiteTemplateId;
  name: string;
  tagline: string;
  description: string;
  story: string;
  logo: SiteImage | null;
  primaryColor: string;
  secondaryColor: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  services: WebsiteServiceItem[];
  photos: WebsitePhotoItem[];
  policies: WebsitePolicyItem[];
  faqs: WebsiteFaqItem[];
}

export interface WebsiteBranchSummary {
  id: string;
  name: string;
  address: string;
  locationLabel: string;
  phone: string;
  facilities: string[];
  openingHours: OpeningHours;
}

export interface ManagerWebsiteData {
  gym: {
    id: string;
    name: string;
    subdomain: string;
    isActive: boolean;
  };
  config: ManagerWebsiteConfig;
  /** Read-only summary of active branches sourced from Branches & Facilities. */
  activeBranches: WebsiteBranchSummary[];
  /** Base public site snapshot used solely to populate template previews with plans/trainers. */
  baseSite: GymSite;
  publicSiteUrl: string;
  generatedAt: string;
  source: 'mock' | 'api';
}

export interface WebsiteValidationErrors {
  name?: string;
  description?: string;
  contactEmail?: string;
  primaryColor?: string;
  secondaryColor?: string;
  services?: string;
  photos?: string;
  policies?: string;
  faqs?: string;
}

export type SaveWebsiteResult =
  | {
      ok: true;
      config: ManagerWebsiteConfig;
      savedAt: string;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: WebsiteValidationErrors;
    };

export type CreatePreviewDraftResult =
  | {
      ok: true;
      draftId: string;
      previewUrl: string;
    }
  | {
      ok: false;
      message: string;
    };

export interface ContrastCheckResult {
  ratio: number;
  passesAA: boolean;
  passesLargeAA: boolean;
  level: 'good' | 'warn' | 'poor';
  recommendedText: '#ffffff' | '#000000';
  adjustedForLight: string;
  adjustedForDark: string;
}

export interface BrandingContrastReport {
  primaryOnLight: ContrastCheckResult;
  primaryOnDark: ContrastCheckResult;
  primaryVsSecondary: ContrastCheckResult;
  secondaryOnLight: ContrastCheckResult;
  hasWarning: boolean;
}
