// Public, listing-level view of a registered gym. Contains only what a gym publishes on its
// public profile: never private member, trainer, owner or financial data.
export type MembershipBillingPeriod = 'day' | 'week' | 'month' | 'quarter' | 'year';

export type GymPreview = {
  id: string;
  slug: string;
  name: string;
  /** Only active, publicly listed gyms may be shown. */
  isActive: boolean;
  logoUrl: string | null;
  coverImageUrl: string | null;
  location: { city: string; area: string | null };
  services: string[];
  facilities: string[];
  /** The gym's own lowest membership price (not a platform package). */
  startingMembership: {
    amount: number;
    currency: string;
    period: MembershipBillingPeriod;
  } | null;
};

export type DataSource = 'api' | 'mock';

export type FeaturedGymsResult = { gyms: GymPreview[]; source: DataSource };
