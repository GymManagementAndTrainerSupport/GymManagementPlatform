// Contract for the public gym directory (SRS Directory module).
// The backend does not expose these endpoints yet: these types are the shape the page expects
// from `GET /public/directory/filters` and `GET /public/directory/gyms` (see api/directory-api.ts).
// Only publicly published information belongs here: never member, staff or financial data.
import type { MembershipBillingPeriod } from '@/features/discovery';

export type Option = { id: string; name: string };

/** Filter values the visitor can choose from, supplied by the backend. */
export type DirectoryFilterOptions = {
  cities: (Option & { areas: Option[] })[];
  /** Each equipment item lists the muscle groups it trains. */
  equipment: (Option & { muscleGroupIds: string[] })[];
  muscleGroups: Option[];
  services: Option[];
  /** Currency that membership prices are filtered and compared in. */
  currency: string;
};

/** Periods the price filter compares. Other plan periods are shown but never compared. */
export type PricePeriod = Extract<MembershipBillingPeriod, 'month' | 'year'>;
export type DirectorySort = 'distance' | 'price' | 'name';

/** Everything that defines one search. Kept in the URL, except the visitor's location. */
export type DirectoryQuery = {
  q: string;
  city: string | null;
  area: string | null;
  /** Only applied when the visitor's location is known. */
  radiusKm: number | null;
  equipment: string[];
  muscleGroups: string[];
  services: string[];
  period: PricePeriod;
  minPrice: number | null;
  maxPrice: number | null;
  allBranchPlans: boolean;
  openNow: boolean;
  sort: DirectorySort;
  page: number;
};

export type Coordinates = { lat: number; lng: number };

export type TimeRange = { open: string; close: string }; // "HH:mm", 24h; close < open = past midnight
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
/** A branch's configured opening hours. A day with an empty list is closed. */
export type OpeningHours = { timeZone: string; weekly: Record<Weekday, TimeRange[]> };

export type DirectoryBranch = {
  id: string;
  name: string;
  city: Option;
  area: Option | null;
  address: string | null;
  /** Null when the branch has not published a map location. Never estimated. */
  coordinates: Coordinates | null;
  /** Null unless the request included the visitor's location. */
  distanceKm: number | null;
  /** Evaluated by the backend against this branch's hours; null when hours are not published. */
  openNow: boolean | null;
  openingHours: OpeningHours | null;
  equipment: string[];
  services: string[];
};

/** A membership plan a gym sells to its members (not a platform package). */
export type MembershipPlan = {
  id: string;
  name: string;
  price: number;
  currency: string;
  period: MembershipBillingPeriod;
  validAtAllBranches: boolean;
  /** Branches the plan is valid at when it is not valid at all of them. */
  branchIds: string[];
};

export type DirectoryGym = {
  id: string;
  slug: string;
  name: string;
  /** Only active gyms may be listed; checked again on the client. */
  isActive: boolean;
  description: string | null;
  coverImage: { url: string; alt: string } | null;
  branchCount: number;
};

export type DirectoryResult = {
  gym: DirectoryGym;
  /** Branches that match the branch-level filters, nearest first when location is known. */
  branches: DirectoryBranch[];
  /** Published plans valid at one or more of `branches`. */
  plans: MembershipPlan[];
  /** Lowest matching plan price for the requested period, or null when there is none. */
  startingPrice: { amount: number; currency: string; period: PricePeriod } | null;
};

export type DirectoryPage = {
  items: DirectoryResult[];
  total: number;
  page: number;
  pageSize: number;
};

export type DirectoryState = { status: 'ready'; data: DirectoryPage } | { status: 'error' };
