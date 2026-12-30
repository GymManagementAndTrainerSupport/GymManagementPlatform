import type {
  FeatureTemplateRecord,
  MembershipPlanRecord,
  PlanBranchOption,
  PlanDurationUnit,
  PlanFeatureItem,
  PlanStatus,
  SaveFeatureInput,
  SavePlanFieldErrors,
  SavePlanInput,
  SaveTemplateFieldErrors,
  SaveTemplateInput,
} from '../types/membership-plans.types';

export const DURATION_UNIT_LABELS: Record<PlanDurationUnit, { singular: string; plural: string }> =
  {
    DAYS: { singular: 'day', plural: 'days' },
    WEEKS: { singular: 'week', plural: 'weeks' },
    MONTHS: { singular: 'month', plural: 'months' },
    YEARS: { singular: 'year', plural: 'years' },
  };

export const DURATION_UNIT_OPTIONS: ReadonlyArray<{ value: PlanDurationUnit; label: string }> = [
  { value: 'DAYS', label: 'Days' },
  { value: 'WEEKS', label: 'Weeks' },
  { value: 'MONTHS', label: 'Months' },
  { value: 'YEARS', label: 'Years' },
];

export const PLAN_LIMITS = {
  nameMax: 80,
  descriptionMax: 300,
  featureNameMax: 80,
  featureDescriptionMax: 160,
  featureLimitMax: 60,
  maxFeatures: 30,
} as const;

let clientIdCounter = 0;

export function makeFeatureId(prefix = 'feat'): string {
  clientIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${clientIdCounter}`;
}

export function formatPlanDuration(value: number, unit: PlanDurationUnit): string {
  const labels = DURATION_UNIT_LABELS[unit];
  return `${value} ${value === 1 ? labels.singular : labels.plural}`;
}

export function countIncludedFeatures(features: ReadonlyArray<{ included: boolean }>): number {
  return features.filter((item) => item.included).length;
}

export function countExcludedFeatures(features: ReadonlyArray<{ included: boolean }>): number {
  return features.filter((item) => !item.included).length;
}

export function resolveInitialSection(rawTab?: string): 'plans' | 'templates' {
  return rawTab === 'templates' ? 'templates' : 'plans';
}

/** Deep-copies feature items with fresh IDs so edits never mutate a source template or plan. */
export function cloneFeaturesForEditor(features: PlanFeatureItem[]): SaveFeatureInput[] {
  return features.map((feature, index) => ({
    id: makeFeatureId(`copy-${index}`),
    name: feature.name,
    description: feature.description ?? '',
    included: feature.included,
    usageLimit: feature.usageLimit ?? '',
  }));
}

export function sanitizeFeatures(features: SaveFeatureInput[]): PlanFeatureItem[] {
  return features
    .map((item, idx) => ({
      id: item.id || makeFeatureId(`f-${idx}`),
      name: item.name.trim().slice(0, PLAN_LIMITS.featureNameMax),
      description: item.description.trim().slice(0, PLAN_LIMITS.featureDescriptionMax) || null,
      included: Boolean(item.included),
      usageLimit: item.usageLimit.trim().slice(0, PLAN_LIMITS.featureLimitMax) || null,
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, PLAN_LIMITS.maxFeatures);
}

export function filterPlans(
  plans: MembershipPlanRecord[],
  search: string,
  status: 'all' | PlanStatus,
  branchId: string
): MembershipPlanRecord[] {
  const term = search.trim().toLowerCase();
  return plans
    .filter((plan) => {
      if (status !== 'all' && plan.status !== status) return false;
      if (branchId !== 'all' && !plan.allBranches && !plan.branchIds.includes(branchId)) {
        return false;
      }
      if (!term) return true;
      return (
        plan.name.toLowerCase().includes(term) ||
        (plan.description?.toLowerCase().includes(term) ?? false) ||
        plan.features.some((f) => f.name.toLowerCase().includes(term))
      );
    })
    .sort((a, b) => a.status.localeCompare(b.status) || a.name.localeCompare(b.name));
}

export function filterTemplates(
  templates: FeatureTemplateRecord[],
  search: string
): FeatureTemplateRecord[] {
  const term = search.trim().toLowerCase();
  return templates
    .filter((template) => {
      if (!term) return true;
      return (
        template.name.toLowerCase().includes(term) ||
        (template.description?.toLowerCase().includes(term) ?? false) ||
        template.features.some((f) => f.name.toLowerCase().includes(term))
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function validateFeatureList(features: SaveFeatureInput[]): string | undefined {
  if (features.length > PLAN_LIMITS.maxFeatures) {
    return `You can include up to ${PLAN_LIMITS.maxFeatures} features.`;
  }
  const hasBlank = features.some((item) => item.name.trim().length === 0);
  if (hasBlank) {
    return 'Each feature must have a name. Remove or complete empty rows.';
  }
  return undefined;
}

export function validatePlanInput(
  input: SavePlanInput,
  existingPlans: MembershipPlanRecord[],
  validBranches: PlanBranchOption[],
  editingId?: string
): SavePlanFieldErrors {
  const errors: SavePlanFieldErrors = {};
  const trimmedName = input.name.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Plan name must be at least 2 characters.';
  } else if (trimmedName.length > PLAN_LIMITS.nameMax) {
    errors.name = `Plan name must be ${PLAN_LIMITS.nameMax} characters or fewer.`;
  } else if (
    existingPlans.some(
      (plan) => plan.id !== editingId && plan.name.toLowerCase() === trimmedName.toLowerCase()
    )
  ) {
    errors.name = 'A membership plan with this name already exists.';
  }

  if (input.description.trim().length > PLAN_LIMITS.descriptionMax) {
    errors.description = `Description must be ${PLAN_LIMITS.descriptionMax} characters or fewer.`;
  }

  const priceNum = Number(input.price);
  if (input.price.trim() === '' || Number.isNaN(priceNum) || priceNum <= 0) {
    errors.price = 'Enter a price greater than 0 ETB.';
  }

  const durationNum = Number(input.durationValue);
  if (
    input.durationValue.trim() === '' ||
    !Number.isInteger(durationNum) ||
    durationNum < 1 ||
    durationNum > 365
  ) {
    errors.durationValue = 'Enter a whole number between 1 and 365.';
  }

  if (!input.allBranches) {
    const validIds = new Set(validBranches.map((branch) => branch.id));
    const selected = input.branchIds.filter((id) => validIds.has(id));
    if (selected.length === 0) {
      errors.branchIds = 'Select at least one branch or enable all-branch access.';
    }
  }

  const featureError = validateFeatureList(input.features);
  if (featureError) errors.features = featureError;

  return errors;
}

export function validateTemplateInput(
  input: SaveTemplateInput,
  existingTemplates: FeatureTemplateRecord[],
  editingId?: string
): SaveTemplateFieldErrors {
  const errors: SaveTemplateFieldErrors = {};
  const trimmedName = input.name.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Template name must be at least 2 characters.';
  } else if (trimmedName.length > PLAN_LIMITS.nameMax) {
    errors.name = `Template name must be ${PLAN_LIMITS.nameMax} characters or fewer.`;
  } else if (
    existingTemplates.some(
      (template) =>
        template.id !== editingId && template.name.toLowerCase() === trimmedName.toLowerCase()
    )
  ) {
    errors.name = 'A feature template with this name already exists.';
  }

  if (input.description.trim().length > PLAN_LIMITS.descriptionMax) {
    errors.description = `Description must be ${PLAN_LIMITS.descriptionMax} characters or fewer.`;
  }

  if (input.features.length === 0) {
    errors.features = 'Add at least one feature to save a template.';
  } else {
    const featureError = validateFeatureList(input.features);
    if (featureError) errors.features = featureError;
  }

  return errors;
}
