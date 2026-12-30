import type { OpeningHours, Weekday } from '@/features/gym-directory';
import { WEEKDAYS, isOpenAt } from '@/features/gym-directory/lib/opening-hours';
import { EMAIL, normalizePhone, phoneOk } from '@/shared/utils/field-rules';
import { validateAvatarUrl } from '@/shared/utils/profile-rules';
import type {
  BranchFacilityItem,
  BranchOpeningStatus,
  BranchPackageLimit,
  ManagerBranchRecord,
  ManagerBranchStatus,
  ReusableFacilityPreset,
  SaveBranchFieldErrors,
  SaveBranchInput,
  SaveFacilityInput,
  WeeklyHoursDraft,
} from '../types/manager-branches.types';

export const BRANCH_LIMITS = {
  nameMax: 80,
  descriptionMax: 400,
  addressMax: 160,
  locationMax: 80,
  facilityNameMax: 80,
  facilityDescriptionMax: 160,
  maxFacilities: 30,
  maxPhotos: 6,
} as const;

let branchIdCounter = 0;

export function makeBranchItemId(prefix = 'item'): string {
  branchIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${branchIdCounter}`;
}

export function getBranchOpeningStatus(
  branch: Pick<ManagerBranchRecord, 'status' | 'openingHours'>,
  referenceDate: Date = new Date()
): BranchOpeningStatus {
  if (branch.status === 'INACTIVE') return 'INACTIVE';
  const open = isOpenAt(branch.openingHours, referenceDate);
  return open ? 'OPEN' : 'CLOSED';
}

export function canAddAnotherBranch(limit: BranchPackageLimit): boolean {
  return limit.currentBranchesCount < limit.maxBranches;
}

export function countAvailableFacilities(facilities: ReadonlyArray<{ status: string }>): number {
  return facilities.filter((item) => item.status === 'AVAILABLE').length;
}

export function filterBranches(
  branches: ManagerBranchRecord[],
  search: string,
  status: 'all' | ManagerBranchStatus
): ManagerBranchRecord[] {
  const term = search.trim().toLowerCase();
  return branches
    .filter((branch) => {
      if (status !== 'all' && branch.status !== status) return false;
      if (!term) return true;
      return (
        branch.name.toLowerCase().includes(term) ||
        branch.address.toLowerCase().includes(term) ||
        branch.locationLabel.toLowerCase().includes(term)
      );
    })
    .sort((a, b) => a.status.localeCompare(b.status) || a.name.localeCompare(b.name));
}

export function openingHoursToDraft(hours: OpeningHours): WeeklyHoursDraft {
  const draft = {} as WeeklyHoursDraft;
  for (const day of WEEKDAYS) {
    const first = hours.weekly[day]?.[0];
    draft[day] = first
      ? { closed: false, open: first.open, close: first.close }
      : { closed: true, open: '06:00', close: '22:00' };
  }
  return draft;
}

export function draftToOpeningHours(draft: WeeklyHoursDraft, timeZone: string): OpeningHours {
  const weekly = {} as OpeningHours['weekly'];
  for (const day of WEEKDAYS) {
    const entry = draft[day];
    weekly[day] = entry && !entry.closed ? [{ open: entry.open, close: entry.close }] : [];
  }
  return { timeZone, weekly };
}

export function copyDayHoursToTargets(
  draft: WeeklyHoursDraft,
  sourceDay: Weekday,
  targets: Weekday[]
): WeeklyHoursDraft {
  const source = draft[sourceDay];
  const next = { ...draft };
  for (const day of targets) {
    next[day] = { ...source };
  }
  return next;
}

/** Creates an independent branch-specific facility entry from a reusable preset. */
export function clonePresetToFacilityInput(preset: ReusableFacilityPreset): SaveFacilityInput {
  return {
    id: makeBranchItemId('fac'),
    name: preset.name,
    description: preset.description ?? '',
    photoUrl: '',
    status: 'AVAILABLE',
  };
}

export function facilitiesToDraft(facilities: BranchFacilityItem[]): SaveFacilityInput[] {
  return facilities.map((facility) => ({
    id: facility.id,
    name: facility.name,
    description: facility.description ?? '',
    photoUrl: facility.photoUrl ?? '',
    status: facility.status,
  }));
}

export function sanitizeFacilities(facilities: SaveFacilityInput[]): BranchFacilityItem[] {
  return facilities
    .map((item) => ({
      id: item.id || makeBranchItemId('fac'),
      name: item.name.trim().slice(0, BRANCH_LIMITS.facilityNameMax),
      description: item.description.trim().slice(0, BRANCH_LIMITS.facilityDescriptionMax) || null,
      photoUrl: item.photoUrl.trim() || null,
      status: item.status === 'UNAVAILABLE' ? ('UNAVAILABLE' as const) : ('AVAILABLE' as const),
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, BRANCH_LIMITS.maxFacilities);
}

const TIME_PATTERN = /^\d{2}:\d{2}$/;

export function validateWeeklyHoursDraft(draft: WeeklyHoursDraft): string | undefined {
  for (const day of WEEKDAYS) {
    const entry = draft[day];
    if (!entry || entry.closed) continue;
    if (!TIME_PATTERN.test(entry.open) || !TIME_PATTERN.test(entry.close)) {
      return 'Use HH:MM format for all open days.';
    }
    if (entry.open >= entry.close && !(entry.open === '00:00' && entry.close === '00:00')) {
      return 'Closing time must be later than opening time (or set 00:00–00:00 for 24h).';
    }
  }
  return undefined;
}

export function validateBranchInput(
  input: SaveBranchInput,
  existingBranches: ManagerBranchRecord[],
  editingId?: string
): SaveBranchFieldErrors {
  const errors: SaveBranchFieldErrors = {};
  const trimmedName = input.name.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Branch name must be at least 2 characters.';
  } else if (trimmedName.length > BRANCH_LIMITS.nameMax) {
    errors.name = `Branch name must be ${BRANCH_LIMITS.nameMax} characters or fewer.`;
  } else if (
    existingBranches.some(
      (branch) => branch.id !== editingId && branch.name.toLowerCase() === trimmedName.toLowerCase()
    )
  ) {
    errors.name = 'A branch with this name already exists.';
  }

  if (input.address.trim().length < 4) {
    errors.address = 'Enter a branch street address.';
  }

  if (input.locationLabel.trim().length < 2) {
    errors.locationLabel = 'Enter a short area or city label.';
  }

  const phone = normalizePhone(input.phone);
  if (!phone || !phoneOk(phone)) {
    errors.phone = 'Enter a valid 10–12 digit contact phone number.';
  }

  const email = input.email.trim();
  if (email.length > 0 && !EMAIL.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const hoursError = validateWeeklyHoursDraft(input.weeklyHours);
  if (hoursError) errors.weeklyHours = hoursError;

  const hasBlankFacility = input.facilities.some((item) => item.name.trim().length === 0);
  if (hasBlankFacility) {
    errors.facilities = 'Each facility must have a name.';
  } else {
    for (const item of input.facilities) {
      if (item.photoUrl.trim()) {
        const photoErr = validateAvatarUrl(item.photoUrl);
        if (photoErr.avatarUrl) {
          errors.facilities = `Invalid facility photo URL for "${item.name.trim()}".`;
          break;
        }
      }
    }
  }

  for (const rawUrl of input.photoUrls) {
    if (!rawUrl.trim()) continue;
    const urlErr = validateAvatarUrl(rawUrl);
    if (urlErr.avatarUrl) {
      errors.photoUrls = 'One or more branch photo URLs are invalid.';
      break;
    }
  }

  return errors;
}
