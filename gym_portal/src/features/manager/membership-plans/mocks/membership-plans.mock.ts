// Development mock data for Manager Membership Plans & Feature Templates.
// Consumed only via membership-plans.service.ts (never imported directly by UI components).
import { getMockBranchesForGym } from '@/features/manager/staff/mocks/manager-staff.mock';
import type {
  FeatureTemplateRecord,
  ManagerMembershipPlansData,
  MembershipPlanRecord,
  PlanFeatureItem,
} from '../types/membership-plans.types';

const plansStore: Map<string, MembershipPlanRecord[]> = ((
  globalThis as { __mockManagerPlansStore?: Map<string, MembershipPlanRecord[]> }
).__mockManagerPlansStore ??= new Map());

const templatesStore: Map<string, FeatureTemplateRecord[]> = ((
  globalThis as { __mockManagerFeatureTemplatesStore?: Map<string, FeatureTemplateRecord[]> }
).__mockManagerFeatureTemplatesStore ??= new Map());

function feat(
  id: string,
  name: string,
  description: string | null,
  included: boolean,
  usageLimit: string | null = null
): PlanFeatureItem {
  return { id, name, description, included, usageLimit };
}

function isoDayOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate);
  copy.setUTCHours(10, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString();
}

function seedTemplates(gymId: string, now: Date): FeatureTemplateRecord[] {
  return [
    {
      id: `${gymId}-tpl-basic`,
      gymId,
      name: 'Basic Plan Template',
      description: 'Essential gym floor and cardio access for everyday workouts.',
      updatedAt: isoDayOffset(now, -30),
      features: [
        feat(
          'tb-1',
          'Access to gym equipment',
          'Free weights, racks, and strength machines.',
          true
        ),
        feat('tb-2', 'Cardio area access', 'Treadmills, bikes, and rowing machines.', true),
        feat('tb-3', 'Shower access', 'Changing rooms and hot showers.', true),
        feat('tb-4', 'Group fitness classes', null, false),
        feat('tb-5', 'Personal training sessions', null, false),
      ],
    },
    {
      id: `${gymId}-tpl-standard`,
      gymId,
      name: 'Standard Plan Template',
      description: 'Balanced preset adding group classes and monthly check-ins.',
      updatedAt: isoDayOffset(now, -18),
      features: [
        feat('ts-1', 'Access to gym equipment', 'Full floor access during open hours.', true),
        feat('ts-2', 'Cardio area access', 'Treadmills, bikes, and rowing bay.', true),
        feat(
          'ts-3',
          'Group fitness classes',
          'Scheduled HIIT and mobility sessions.',
          true,
          '8 classes / month'
        ),
        feat('ts-4', 'Shower access', null, true),
        feat(
          'ts-5',
          'Personal training sessions',
          'Optional add-on coaching.',
          true,
          '1 session / month'
        ),
        feat('ts-6', 'Locker access', 'Dedicated rental locker available separately.', false),
      ],
    },
    {
      id: `${gymId}-tpl-premium`,
      gymId,
      name: 'Premium Plan Template',
      description: 'Full-service preset with coaching, classes, locker, and nutrition support.',
      updatedAt: isoDayOffset(now, -10),
      features: [
        feat('tp-1', 'Access to gym equipment', 'Priority access to all zones.', true),
        feat('tp-2', 'Cardio area access', null, true),
        feat('tp-3', 'Group fitness classes', 'Unlimited scheduled classes.', true, 'Unlimited'),
        feat(
          'tp-4',
          'Personal training sessions',
          '1-on-1 coaching sessions.',
          true,
          '4 sessions / month'
        ),
        feat(
          'tp-5',
          'Nutrition consultation',
          'Monthly goal & meal review.',
          true,
          '1 session / month'
        ),
        feat('tp-6', 'Locker access', 'Dedicated day-use locker included.', true),
        feat('tp-7', 'Shower access', 'Towel and shower access.', true),
      ],
    },
  ];
}

function seedPlans(gymId: string, now: Date): MembershipPlanRecord[] {
  if (gymId === 'mock-gym-b') {
    return [
      {
        id: 'plan-b-piassa-monthly',
        gymId,
        name: 'Piassa Monthly',
        description: 'Full access to Piassa Branch equipment and cardio floor.',
        price: 1600,
        currency: 'ETB',
        durationValue: 1,
        durationUnit: 'MONTHS',
        allBranches: false,
        branchIds: ['branch-b-piassa'],
        branchNames: ['Piassa Branch'],
        status: 'ACTIVE',
        features: [
          feat('pb-1', 'Access to gym equipment', 'All strength machines and free weights.', true),
          feat('pb-2', 'Cardio area access', null, true),
          feat('pb-3', 'Shower access', null, true),
          feat('pb-4', 'Personal training sessions', null, false),
        ],
        appliedTemplateName: 'Basic Plan Template',
        hasHistoricalRecords: true,
        activeMembersCount: 9,
        createdAt: isoDayOffset(now, -180),
        updatedAt: isoDayOffset(now, -15),
      },
    ];
  }

  return [
    {
      id: 'plan-a-all-monthly',
      gymId,
      name: 'All-Branch Monthly',
      description: 'Flexible monthly plan covering every branch with group classes included.',
      price: 2400,
      currency: 'ETB',
      durationValue: 1,
      durationUnit: 'MONTHS',
      allBranches: true,
      branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
      status: 'ACTIVE',
      features: [
        feat('pa1-1', 'Access to gym equipment', 'Full floor access across all branches.', true),
        feat('pa1-2', 'Cardio area access', 'Treadmills, bikes, and rowing bay.', true),
        feat(
          'pa1-3',
          'Group fitness classes',
          'Scheduled HIIT and mobility classes.',
          true,
          '8 classes / month'
        ),
        feat('pa1-4', 'Shower access', null, true),
        feat(
          'pa1-5',
          'Personal training sessions',
          'Starter coaching check-in.',
          true,
          '1 session / month'
        ),
        feat('pa1-6', 'Locker access', 'Separate locker rental required.', false),
      ],
      appliedTemplateName: 'Standard Plan Template',
      hasHistoricalRecords: true,
      activeMembersCount: 84,
      createdAt: isoDayOffset(now, -280),
      updatedAt: isoDayOffset(now, -14),
    },
    {
      id: 'plan-a-all-yearly',
      gymId,
      name: 'All-Branch Yearly',
      description:
        'Best-value annual membership with coaching sessions and nutrition consultation.',
      price: 24000,
      currency: 'ETB',
      durationValue: 1,
      durationUnit: 'YEARS',
      allBranches: true,
      branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
      status: 'ACTIVE',
      features: [
        feat('pa2-1', 'Access to gym equipment', 'All branches and priority zones.', true),
        feat('pa2-2', 'Cardio area access', null, true),
        feat('pa2-3', 'Group fitness classes', 'Unlimited scheduled classes.', true, 'Unlimited'),
        feat('pa2-4', 'Personal training sessions', '1-on-1 coaching.', true, '2 sessions / month'),
        feat(
          'pa2-5',
          'Nutrition consultation',
          'Quarterly diet and habit check-in.',
          true,
          '4 sessions / year'
        ),
        feat('pa2-6', 'Locker access', 'Included for the active membership year.', true),
        feat('pa2-7', 'Shower access', null, true),
      ],
      appliedTemplateName: 'Premium Plan Template',
      hasHistoricalRecords: true,
      activeMembersCount: 52,
      createdAt: isoDayOffset(now, -320),
      updatedAt: isoDayOffset(now, -9),
    },
    {
      id: 'plan-a-bole-monthly',
      gymId,
      name: 'Bole Branch Monthly',
      description: 'Affordable single-branch access at Bole Main Branch.',
      price: 1800,
      currency: 'ETB',
      durationValue: 1,
      durationUnit: 'MONTHS',
      allBranches: false,
      branchIds: ['branch-a-bole'],
      branchNames: ['Bole Main Branch'],
      status: 'ACTIVE',
      features: [
        feat('pa3-1', 'Access to gym equipment', 'Bole Main Branch floor access.', true),
        feat('pa3-2', 'Cardio area access', null, true),
        feat('pa3-3', 'Shower access', null, true),
        feat('pa3-4', 'Group fitness classes', null, false),
      ],
      appliedTemplateName: 'Basic Plan Template',
      hasHistoricalRecords: true,
      activeMembersCount: 38,
      createdAt: isoDayOffset(now, -210),
      updatedAt: isoDayOffset(now, -25),
    },
    {
      id: 'plan-a-kazanchis-monthly',
      gymId,
      name: 'Kazanchis Monthly',
      description: 'Single-branch membership tailored for Kazanchis Branch.',
      price: 1700,
      currency: 'ETB',
      durationValue: 1,
      durationUnit: 'MONTHS',
      allBranches: false,
      branchIds: ['branch-a-kazanchis'],
      branchNames: ['Kazanchis Branch'],
      status: 'ACTIVE',
      features: [
        feat('pa4-1', 'Access to gym equipment', 'Kazanchis Branch strength zone.', true),
        feat('pa4-2', 'Cardio area access', null, true),
        feat('pa4-3', 'Shower access', null, true),
        feat('pa4-4', 'Personal training sessions', null, false),
      ],
      appliedTemplateName: 'Basic Plan Template',
      hasHistoricalRecords: true,
      activeMembersCount: 22,
      createdAt: isoDayOffset(now, -165),
      updatedAt: isoDayOffset(now, -22),
    },
    {
      id: 'plan-a-legacy-trial',
      gymId,
      name: '14-Day Intro Pass',
      description: 'Former promotional pass paused for seasonal review.',
      price: 900,
      currency: 'ETB',
      durationValue: 14,
      durationUnit: 'DAYS',
      allBranches: false,
      branchIds: ['branch-a-bole'],
      branchNames: ['Bole Main Branch'],
      status: 'INACTIVE',
      features: [
        feat('pa5-1', 'Access to gym equipment', 'Off-peak weekday access.', true),
        feat('pa5-2', 'Cardio area access', null, true),
        feat('pa5-3', 'Nutrition consultation', null, false),
      ],
      appliedTemplateName: null,
      hasHistoricalRecords: true,
      activeMembersCount: 0,
      createdAt: isoDayOffset(now, -120),
      updatedAt: isoDayOffset(now, -40),
    },
  ];
}

export function getOrSeedMockPlans(gymId: string, now: Date): MembershipPlanRecord[] {
  const existing = plansStore.get(gymId);
  if (existing) return existing;
  const seeded = seedPlans(gymId, now);
  plansStore.set(gymId, seeded);
  return seeded;
}

export function saveMockPlans(gymId: string, plans: MembershipPlanRecord[]): void {
  plansStore.set(gymId, plans);
}

export function getOrSeedMockTemplates(gymId: string, now: Date): FeatureTemplateRecord[] {
  const existing = templatesStore.get(gymId);
  if (existing) return existing;
  const seeded = seedTemplates(gymId, now);
  templatesStore.set(gymId, seeded);
  return seeded;
}

export function saveMockTemplates(gymId: string, templates: FeatureTemplateRecord[]): void {
  templatesStore.set(gymId, templates);
}

export function resetMockMembershipPlansForTest(): void {
  plansStore.clear();
  templatesStore.clear();
}

export function createMockMembershipPlansData(
  options: {
    gymId?: string;
    gymName?: string;
    referenceDate?: Date;
  } = {}
): ManagerMembershipPlansData {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const isSecondaryGym = gymId === 'mock-gym-b';
  const gymName = options.gymName ?? (isSecondaryGym ? 'Sample Gym B' : 'Sample Gym A');

  return {
    gym: { id: gymId, name: gymName },
    plans: getOrSeedMockPlans(gymId, now).map((plan) => ({
      ...plan,
      branchIds: [...plan.branchIds],
      branchNames: [...plan.branchNames],
      features: plan.features.map((f) => ({ ...f })),
    })),
    templates: getOrSeedMockTemplates(gymId, now).map((template) => ({
      ...template,
      features: template.features.map((f) => ({ ...f })),
    })),
    branches: getMockBranchesForGym(gymId),
    generatedAt: now.toISOString(),
    source: 'mock',
  };
}
