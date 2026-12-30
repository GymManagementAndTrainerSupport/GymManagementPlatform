// Public website of one gym. Everything here is what the gym has published for guests; never
// member, staff, payment or internal data. The backend does not expose it yet: this is the shape
// expected from `GET /public/sites/{subdomain}` (see api/gym-site-api.ts).
import type { MembershipPlan, OpeningHours, Coordinates } from '@/features/gym-directory';

export const SITE_TEMPLATES = ['modern', 'classic', 'boutique'] as const;
export type SiteTemplateId = (typeof SITE_TEMPLATES)[number];
export const isSiteTemplateId = (value: string): value is SiteTemplateId =>
  (SITE_TEMPLATES as readonly string[]).includes(value);

export type SiteImage = { url: string; alt: string };

export type SiteBranch = {
  id: string;
  name: string;
  city: string;
  area: string | null;
  address: string | null;
  /** Null when the branch has not published a map position. */
  coordinates: Coordinates | null;
  phone: string | null;
  /** Null when opening hours are not published. */
  openingHours: OpeningHours | null;
  /** Equipment and service names at this branch (branches can differ). */
  equipment: string[];
  services: string[];
};

/** A membership plan the gym sells to its members (never a platform package). */
export type SitePlan = MembershipPlan & { description: string | null; benefits: string[] };

export type SiteTrainer = {
  id: string;
  name: string;
  photo: SiteImage | null;
  bio: string | null;
  specialties: string[];
  branchIds: string[];
};

export type GymSite = {
  gym: {
    id: string;
    slug: string;
    /** Host label of the gym's website: `{subdomain}.{root domain}`. */
    subdomain: string;
    name: string;
    tagline: string | null;
    description: string | null;
    /** Longer story or mission; null when the gym has not written one. */
    story: string | null;
    logo: SiteImage | null;
    heroImage: SiteImage | null;
  };
  website: {
    template: SiteTemplateId;
    /** Hex colours (#rrggbb) set by the manager; checked again before use. */
    primaryColor: string;
    secondaryColor: string;
    /** Language of the gym's own content and the site's interface text. */
    locale: 'en' | 'am';
  };
  contact: { phone: string | null; email: string | null; address?: string | null };
  /** Services offered by the gym as a whole. */
  services: string[];
  branches: SiteBranch[];
  plans: SitePlan[];
  trainers: SiteTrainer[];
  gallery: SiteImage[];
  faqs: { id: string; question: string; answer: string }[];
  policies: { id: string; title: string; body: string }[];
};

export type SitePageKey =
  | 'home'
  | 'about'
  | 'branches'
  | 'branch'
  | 'membership'
  | 'trainers'
  | 'gallery'
  | 'contact'
  | 'faq';
