export type PlanDurationUnit = 'DAYS' | 'WEEKS' | 'MONTHS' | 'YEARS';
export type PlanStatus = 'ACTIVE' | 'INACTIVE';

export interface PlanBranchOption {
  id: string;
  name: string;
}

export interface PlanFeatureItem {
  id: string;
  name: string;
  description: string | null;
  included: boolean;
  usageLimit: string | null;
}

export interface FeatureTemplateRecord {
  id: string;
  gymId: string;
  name: string;
  description: string | null;
  features: PlanFeatureItem[];
  updatedAt: string;
}

/**
 * Gym membership plan sold to members (distinct from SaaS Platform Packages).
 * Snapshotted onto memberships at sale time (FR-MEM-17).
 */
export interface MembershipPlanRecord {
  id: string;
  gymId: string;
  name: string;
  description: string | null;
  price: number;
  currency: 'ETB';
  durationValue: number;
  durationUnit: PlanDurationUnit;
  allBranches: boolean;
  branchIds: string[];
  branchNames: string[];
  status: PlanStatus;
  features: PlanFeatureItem[];
  appliedTemplateName: string | null;
  hasHistoricalRecords: boolean;
  activeMembersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SaveFeatureInput {
  id: string;
  name: string;
  description: string;
  included: boolean;
  usageLimit: string;
}

export interface SavePlanInput {
  name: string;
  description: string;
  price: string;
  durationValue: string;
  durationUnit: PlanDurationUnit;
  allBranches: boolean;
  branchIds: string[];
  status: PlanStatus;
  features: SaveFeatureInput[];
  appliedTemplateName: string | null;
}

export type SavePlanFieldErrors = Partial<
  Record<'name' | 'description' | 'price' | 'durationValue' | 'branchIds' | 'features', string>
>;

export interface SaveTemplateInput {
  name: string;
  description: string;
  features: SaveFeatureInput[];
}

export type SaveTemplateFieldErrors = Partial<Record<'name' | 'description' | 'features', string>>;

export type PlanMutationResult =
  | { ok: true; plan: MembershipPlanRecord; source: 'mock' | 'api' }
  | { ok: false; message: string; fieldErrors?: SavePlanFieldErrors };

export type PlanDeleteResult =
  { ok: true; deletedId: string; source: 'mock' | 'api' } | { ok: false; message: string };

export type TemplateMutationResult =
  | { ok: true; template: FeatureTemplateRecord; source: 'mock' | 'api' }
  | { ok: false; message: string; fieldErrors?: SaveTemplateFieldErrors };

export type TemplateDeleteResult =
  { ok: true; deletedId: string; source: 'mock' | 'api' } | { ok: false; message: string };

export interface ManagerMembershipPlansData {
  gym: { id: string; name: string };
  plans: MembershipPlanRecord[];
  templates: FeatureTemplateRecord[];
  branches: PlanBranchOption[];
  generatedAt: string;
  source: 'mock' | 'api';
}
