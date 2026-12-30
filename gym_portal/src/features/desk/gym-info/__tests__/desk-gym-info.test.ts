import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildWeeklyScheduleRows,
  formatTimeRangesLabel,
  getTodayWeekdayForBranch,
  toTelHref,
} from '../lib/desk-gym-info-rules';
import {
  DeskGymInfoUnavailableError,
  getDeskGymInformation,
} from '../services/desk-gym-info.service';

const fixedTuesday = new Date('2026-12-29T10:00:00.000Z'); // Tuesday in Africa/Addis_Ababa

describe('receptionist gym information service and schedule formatting', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('scopes overview, assigned branch, special hours, and contacts to the active gym and rejects disabled mock mode', async () => {
    const gymA = await getDeskGymInformation({
      gymId: 'mock-gym-a',
      receptionistName: 'Hana Receptionist',
      referenceDate: fixedTuesday,
    });
    expect(gymA.gym.name).toBe('Sample Gym A');
    expect(gymA.branch.name).toBe('Bole Main Branch');
    expect(gymA.branch.specialHours.length).toBeGreaterThanOrEqual(2);
    expect(gymA.contacts.gymManagement.phone).toBeTruthy();
    expect(gymA.contacts.branchManager.phone).toBeTruthy();
    expect(gymA.contacts.emergency?.phone).toBeTruthy();

    const kazanchis = await getDeskGymInformation({
      gymId: 'mock-gym-a',
      branchId: 'branch-a-kazanchis',
      referenceDate: fixedTuesday,
    });
    expect(kazanchis.branch.name).toBe('Kazanchis Branch');
    expect(kazanchis.branch.gymId).toBe('mock-gym-a');

    const gymB = await getDeskGymInformation({
      gymId: 'mock-gym-b',
      referenceDate: fixedTuesday,
    });
    expect(gymB.gym.name).toBe('Sample Gym B');
    expect(gymB.branch.name).toBe('Piassa Branch');
    expect(gymB.gym.logoUrl).toBeNull();

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskGymInformation({ gymId: 'mock-gym-a', referenceDate: fixedTuesday })
    ).rejects.toBeInstanceOf(DeskGymInfoUnavailableError);
  });

  it('formats weekly schedule rows, closed days, split shifts, 24h ranges, today detection, and tel hrefs', async () => {
    const gymA = await getDeskGymInformation({ gymId: 'mock-gym-a', referenceDate: fixedTuesday });
    const rowsA = buildWeeklyScheduleRows(gymA.branch.openingHours);

    expect(rowsA).toHaveLength(7);
    expect(rowsA.find((r) => r.day === 'mon')?.hoursLabel).toBe('06:00 – 22:00');
    expect(rowsA.find((r) => r.day === 'sun')).toMatchObject({
      isClosed: true,
      hoursLabel: 'Closed',
    });
    expect(getTodayWeekdayForBranch(gymA.branch.openingHours, fixedTuesday)).toBe('tue');

    const gymB = await getDeskGymInformation({ gymId: 'mock-gym-b', referenceDate: fixedTuesday });
    const rowsB = buildWeeklyScheduleRows(gymB.branch.openingHours);
    expect(rowsB.find((r) => r.day === 'mon')?.hoursLabel).toBe('06:00 – 10:00, 16:00 – 21:00');

    expect(formatTimeRangesLabel([{ open: '00:00', close: '00:00' }])).toBe('24 Hours');
    expect(toTelHref('+251 11 662 4400')).toBe('tel:+251116624400');
  });
});
