// A subscription package that a gym business buys from the platform.
// Not to be confused with a gym's own membership plans (features/membership-plans).
// Values come from the platform's package configuration and change over time; never hardcode them.
export type PackageBillingPeriod = 'month' | 'quarter' | 'year';

export type PlatformPackage = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  price: number;
  currency: string;
  billingPeriod: PackageBillingPeriod;
  /** null = unlimited */
  maxBranches: number | null;
  maxMembers: number | null;
  maxTrainers: number | null;
  /** Human-readable AI capabilities included in this package (empty = none). */
  aiCapabilities: string[];
};

export type PlatformPackagesResult = {
  packages: PlatformPackage[];
  source: 'api' | 'mock';
};
