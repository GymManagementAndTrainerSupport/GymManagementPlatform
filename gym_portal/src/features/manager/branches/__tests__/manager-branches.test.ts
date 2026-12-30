import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canAddAnotherBranch,
  clonePresetToFacilityInput,
  copyDayHoursToTargets,
  filterBranches,
  getBranchOpeningStatus,
  validateBranchInput,
} from '../lib/manager-branches-rules';
import {
  REUSABLE_FACILITY_PRESETS,
  resetMockManagerBranchesForTest,
} from '../mocks/manager-branches.mock';
import {
  ManagerBranchesUnavailableError,
  createManagerBranch,
  getManagerBranchesData,
  saveBranchFacilities,
  saveBranchOpeningHours,
  setManagerBranchStatus,
  updateManagerBranch,
} from '../services/manager-branches.service';
import type { SaveBranchInput } from '../types/manager-branches.types';

// Wednesday 10:00 UTC = Wednesday 13:00 Africa/Addis_Ababa (within 06:00–22:00)
const wedMidday = new Date('2026-12-30T10:00:00.000Z');
// Sunday 10:00 UTC = Sunday 13:00 Africa/Addis_Ababa (closed on Sunday)
const sunMidday = new Date('2026-12-27T10:00:00.000Z');

const validBranchInput: SaveBranchInput = {
  name: 'Sarbet Branch',
  description: 'New branch in Sarbet.',
  address: 'Old Airport Road, Near Bisrate Gabriel',
  locationLabel: 'Nifas Silk-Lafto, Addis Ababa',
  phone: '0113712200',
  email: 'sarbet@samplegyma.example',
  status: 'ACTIVE',
  timeZone: 'Africa/Addis_Ababa',
  weeklyHours: {
    mon: { closed: false, open: '06:00', close: '22:00' },
    tue: { closed: false, open: '06:00', close: '22:00' },
    wed: { closed: false, open: '06:00', close: '22:00' },
    thu: { closed: false, open: '06:00', close: '22:00' },
    fri: { closed: false, open: '06:00', close: '22:00' },
    sat: { closed: false, open: '07:00', close: '20:00' },
    sun: { closed: true, open: '08:00', close: '18:00' },
  },
  facilities: [clonePresetToFacilityInput(REUSABLE_FACILITY_PRESETS[0])],
  photoUrls: ['/images/mock/gym-sites/floor-1.jpg'],
};

describe('manager branches and facilities', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockManagerBranchesForTest();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockManagerBranchesForTest();
  });

  it('computes open, closed, and inactive branch opening status using branch timezone', async () => {
    const data = await getManagerBranchesData({ gymId: 'mock-gym-a', referenceDate: wedMidday });
    const bole = data.branches[0];

    expect(getBranchOpeningStatus(bole, wedMidday)).toBe('OPEN');
    expect(getBranchOpeningStatus(bole, sunMidday)).toBe('CLOSED');
    expect(getBranchOpeningStatus({ ...bole, status: 'INACTIVE' }, wedMidday)).toBe('INACTIVE');
  });

  it('copies opening hours across target days and validates branch inputs', async () => {
    const copied = copyDayHoursToTargets(validBranchInput.weeklyHours, 'mon', [
      'tue',
      'wed',
      'sun',
    ]);
    expect(copied.sun).toEqual({ closed: false, open: '06:00', close: '22:00' });

    const data = await getManagerBranchesData({ gymId: 'mock-gym-a', referenceDate: wedMidday });
    const duplicate = validateBranchInput(
      {
        ...validBranchInput,
        name: data.branches[0].name,
        phone: '123',
        email: 'bad-email',
        weeklyHours: {
          ...validBranchInput.weeklyHours,
          mon: { closed: false, open: '20:00', close: '08:00' },
        },
      },
      data.branches
    );

    expect(duplicate.name).toBeDefined();
    expect(duplicate.phone).toBeDefined();
    expect(duplicate.email).toBeDefined();
    expect(duplicate.weeklyHours).toBeDefined();
  });

  it('enforces the platform subscription package branch limit strictly', async () => {
    const before = await getManagerBranchesData({ gymId: 'mock-gym-a', referenceDate: wedMidday });
    expect(before.packageLimit.currentBranchesCount).toBe(2);
    expect(before.packageLimit.maxBranches).toBe(3);
    expect(canAddAnotherBranch(before.packageLimit)).toBe(true);

    const added = await createManagerBranch(
      { gymId: 'mock-gym-a', referenceDate: wedMidday },
      validBranchInput
    );
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.packageLimit.currentBranchesCount).toBe(3);
    expect(canAddAnotherBranch(added.packageLimit)).toBe(false);

    // Attempting a 4th branch must be blocked
    const blocked = await createManagerBranch(
      { gymId: 'mock-gym-a', referenceDate: wedMidday },
      { ...validBranchInput, name: 'CMC Branch' }
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.limitReached).toBe(true);
      expect(blocked.message).toMatch(/upgrade/i);
    }
  });

  it('keeps facilities independent per branch and supports section updates & deactivation', async () => {
    const data = await getManagerBranchesData({ gymId: 'mock-gym-a', referenceDate: wedMidday });
    const [bole, kazanchis] = data.branches;

    const customPool = {
      id: 'fac-custom-pool',
      name: 'Rooftop Pool',
      description: 'Heated lane pool',
      photoUrl: '',
      status: 'AVAILABLE' as const,
    };

    const updatedFacilities = await saveBranchFacilities(
      { gymId: 'mock-gym-a', referenceDate: wedMidday },
      bole.id,
      [
        ...bole.facilities.map((f) => ({
          ...f,
          description: f.description ?? '',
          photoUrl: f.photoUrl ?? '',
        })),
        customPool,
      ]
    );
    expect(updatedFacilities.ok).toBe(true);

    const reloaded = await getManagerBranchesData({
      gymId: 'mock-gym-a',
      referenceDate: wedMidday,
    });
    const reloadedBole = reloaded.branches.find((b) => b.id === bole.id)!;
    const reloadedKazanchis = reloaded.branches.find((b) => b.id === kazanchis.id)!;

    expect(reloadedBole.facilities.some((f) => f.name === 'Rooftop Pool')).toBe(true);
    expect(reloadedKazanchis.facilities.some((f) => f.name === 'Rooftop Pool')).toBe(false);

    // Section opening-hours update
    const updatedHours = await saveBranchOpeningHours(
      { gymId: 'mock-gym-a', referenceDate: wedMidday },
      bole.id,
      {
        timeZone: 'Africa/Addis_Ababa',
        weekly: { ...bole.openingHours.weekly, sun: [{ open: '09:00', close: '17:00' }] },
      }
    );
    expect(updatedHours.ok).toBe(true);
    if (updatedHours.ok) {
      expect(getBranchOpeningStatus(updatedHours.branch, sunMidday)).toBe('OPEN');
    }

    // Update full branch & deactivate (record preserved)
    const edited = await updateManagerBranch(
      { gymId: 'mock-gym-a', referenceDate: wedMidday },
      kazanchis.id,
      { ...validBranchInput, name: 'Kazanchis Branch' }
    );
    expect(edited.ok).toBe(true);

    const deactivated = await setManagerBranchStatus(
      { gymId: 'mock-gym-a', referenceDate: wedMidday },
      kazanchis.id,
      'INACTIVE'
    );
    expect(deactivated.ok).toBe(true);
    if (deactivated.ok) {
      expect(deactivated.branch.status).toBe('INACTIVE');
      expect(getBranchOpeningStatus(deactivated.branch, wedMidday)).toBe('INACTIVE');
    }

    // Cross-gym mutation rejected & filtering works
    const crossGym = await setManagerBranchStatus(
      { gymId: 'mock-gym-b', referenceDate: wedMidday },
      bole.id,
      'INACTIVE'
    );
    expect(crossGym.ok).toBe(false);

    expect(filterBranches(reloaded.branches, 'bole', 'all').map((b) => b.id)).toEqual([bole.id]);
  });

  it('throws ManagerBranchesUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getManagerBranchesData({ referenceDate: wedMidday })).rejects.toThrow(
      ManagerBranchesUnavailableError
    );
  });
});
