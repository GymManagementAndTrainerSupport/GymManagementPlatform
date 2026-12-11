// A subscription package that a gym business buys from the platform (FR-PKG-01).
// Not to be confused with a gym's own membership plans (features/membership-plans).
// Values come from the platform's package configuration (Admin) and change over time; never
// hardcode them. Shape expected from `GET /public/platform-packages` (see api/platform-packages-api.ts).
export type PackageBillingPeriod = 'month' | 'quarter' | 'year';

export type PlatformPackage = {
  id: string;
  name: string;
  description: string | null;
  /** Only active packages are listed publicly (FR-PKG-02); checked again on the client. */
  isActive: boolean;
  /** Set by the Admin to highlight a package. Nothing is highlighted when no package has it. */
  isFeatured: boolean;
  price: number;
  currency: string;
  billingPeriod: PackageBillingPeriod;
  /** Limits: null means the package is explicitly unlimited for that resource. 0 is a real 0. */
  maxBranches: number | null;
  maxMembers: number | null;
  maxTrainers: number | null;
  /** AI features included in this package (FR-PKG-11). Empty means none are included. */
  aiCapabilities: string[];
  /**
   * Monthly AI requests per gym (FR-PKG-11): a number, 'unlimited', or null when the package
   * does not specify one (shown as "not specified", never as 0 or unlimited).
   */
  aiMonthlyRequestLimit: number | 'unlimited' | null;
  /** Any other features the package lists explicitly. */
  features: string[];
};
