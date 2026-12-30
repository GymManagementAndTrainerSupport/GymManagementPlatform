import { EMAIL, dateOfBirthOk, phoneOk } from '@/shared/utils/field-rules';
import type {
  DeskBranchOption,
  DeskPlanOption,
  DeskTrainerOption,
  RegisterDeskMemberFieldErrors,
  RegisterDeskMemberInput,
} from '../types/desk-members.types';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function todayIsoDate(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates membership expiry per SRS FR-MEM-08:
 * - Monthly: starts on chosen date, ends one calendar month later minus one day.
 * - Yearly: starts on chosen date, ends one calendar year later.
 */
export function calculateMembershipEndDate(
  startDateIso: string,
  period: DeskPlanOption['period']
): string {
  if (!isValidIsoDate(startDateIso)) return startDateIso;
  const [yStr, mStr, dStr] = startDateIso.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const day = Number(dStr);

  if (period === 'monthly') {
    const targetMonthLastDay = new Date(Date.UTC(year, monthIndex + 2, 0)).getUTCDate();
    const clampedDay = Math.min(day, targetMonthLastDay);
    const end = new Date(Date.UTC(year, monthIndex + 1, clampedDay));
    end.setUTCDate(end.getUTCDate() - 1);
    return end.toISOString().slice(0, 10);
  }

  const targetYearLastDay = new Date(Date.UTC(year + 1, monthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, targetYearLastDay);
  const end = new Date(Date.UTC(year + 1, monthIndex, clampedDay));
  return end.toISOString().slice(0, 10);
}

/** Active plans available at the chosen branch (FR-MEM-01, FR-MEM-02, FR-MEM-14). */
export function getPlansForBranch(plans: DeskPlanOption[], branchId: string): DeskPlanOption[] {
  if (!branchId) return [];
  return plans.filter((plan) => plan.validAtAllBranches || plan.branchIds.includes(branchId));
}

/** Trainers linked to the chosen branch (FR-TRN-01, FR-TRN-02). */
export function getTrainersForBranch(
  trainers: DeskTrainerOption[],
  branchId: string
): DeskTrainerOption[] {
  if (!branchId) return [];
  return trainers.filter((trainer) => trainer.branchIds.includes(branchId));
}

export function createEmptyRegisterDeskMemberInput(
  branchOptions: DeskBranchOption[],
  referenceDate: Date = new Date()
): RegisterDeskMemberInput {
  const firstActiveBranch = branchOptions.find((branch) => branch.isActive) ?? branchOptions[0];
  return {
    fullName: '',
    phone: '',
    email: '',
    gender: '',
    dateOfBirth: '',
    branchId: firstActiveBranch?.id ?? '',
    inviteMethod: 'PHONE',
    assignedTrainerId: '',
    sellPlan: false,
    planId: '',
    startDate: todayIsoDate(referenceDate),
  };
}

/**
 * Validates new member details against SRS FR-MEM-03, FR-MEM-08, FR-MEM-14, FR-MEM-16, and FR-ACC-06.
 */
export function validateDeskMemberRegistration(
  input: RegisterDeskMemberInput,
  catalog: {
    branchOptions: DeskBranchOption[];
    planOptions: DeskPlanOption[];
    trainerOptions: DeskTrainerOption[];
  },
  referenceDate: Date = new Date()
): RegisterDeskMemberFieldErrors {
  const errors: RegisterDeskMemberFieldErrors = {};

  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Enter the member’s full name (2–100 characters).';
  }

  if (!phoneOk(input.phone)) {
    errors.phone = 'Enter a valid phone number (e.g. 0911223344 or +251911223344).';
  }

  const email = input.email.trim();
  if (input.inviteMethod === 'EMAIL') {
    if (!email || !EMAIL.test(email) || email.length > 254) {
      errors.email = 'A valid email address is required for email invitations.';
    }
  } else if (email && (!EMAIL.test(email) || email.length > 254)) {
    errors.email = 'Enter a valid email address or leave blank for phone-only login.';
  }

  if (input.gender !== 'FEMALE' && input.gender !== 'MALE') {
    errors.gender = 'Select gender (required for gym demographics reports).';
  }

  if (!dateOfBirthOk(input.dateOfBirth, referenceDate)) {
    errors.dateOfBirth = 'Enter a valid past date of birth.';
  }

  const selectedBranch = catalog.branchOptions.find((branch) => branch.id === input.branchId);
  if (!selectedBranch || !selectedBranch.isActive) {
    errors.branchId = 'Select an active branch.';
  }

  if (input.assignedTrainerId) {
    const validTrainer = getTrainersForBranch(catalog.trainerOptions, input.branchId).some(
      (trainer) => trainer.id === input.assignedTrainerId
    );
    if (!validTrainer) {
      errors.assignedTrainerId = 'Selected trainer is not linked to the chosen branch.';
    }
  }

  if (input.sellPlan) {
    const branchPlans = getPlansForBranch(catalog.planOptions, input.branchId);
    if (!input.planId || !branchPlans.some((plan) => plan.id === input.planId)) {
      errors.planId = 'Select an active membership plan valid at this branch.';
    }

    const today = todayIsoDate(referenceDate);
    if (!isValidIsoDate(input.startDate) || input.startDate < today) {
      errors.startDate = 'Start date must be today or a future calendar date.';
    }
  }

  return errors;
}
