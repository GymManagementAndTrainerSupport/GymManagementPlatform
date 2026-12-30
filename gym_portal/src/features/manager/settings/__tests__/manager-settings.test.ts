import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  areGymSettingsEqual,
  hasGymSettingsErrors,
  validateGymSettings,
} from '../lib/manager-settings-rules';
import { resetMockManagerGymSettingsForTest } from '../mocks/manager-settings.mock';
import {
  ManagerGymSettingsUnavailableError,
  getManagerGymSettingsData,
  saveManagerGymSettings,
} from '../services/manager-settings.service';

const REF_DATE = new Date('2026-12-31T09:00:00Z');

describe('manager gym settings', () => {
  beforeEach(() => {
    resetMockManagerGymSettingsForTest();
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockManagerGymSettingsForTest();
  });

  it('throws ManagerGymSettingsUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getManagerGymSettingsData({ gymId: 'mock-gym-a', referenceDate: REF_DATE })
    ).rejects.toBeInstanceOf(ManagerGymSettingsUnavailableError);
    const sample = {
      general: {
        internalName: 'Sample Gym A',
        internalPhone: '0116624410',
        internalEmail: 'ops@samplegyma.example',
        timeZone: 'Africa/Addis_Ababa',
      },
      membership: {
        expiryRemindersEnabled: true,
        expiringSoonDays: 7,
        gracePeriodDays: 3,
        requireCancellationReason: true,
      },
      attendance: {
        qrRefreshSeconds: 30,
        duplicateWindowSeconds: 60,
        inactiveFollowUpDays: 14,
        allowManualCodeCheckIn: true,
      },
      notifications: {
        emailChannelEnabled: true,
        telegramChannelEnabled: true,
        expiryAndRenewalRemindersEnabled: true,
        appointmentNotificationsEnabled: true,
        appointmentReminderHours: 24,
        paymentAndVoidNoticesEnabled: true,
      },
    };
    await expect(
      saveManagerGymSettings({ gymId: 'mock-gym-a', referenceDate: REF_DATE }, sample)
    ).rejects.toBeInstanceOf(ManagerGymSettingsUnavailableError);
  });

  it('seeds SRS-aligned defaults', async () => {
    const data = await getManagerGymSettingsData({
      gymId: 'mock-gym-a',
      gymName: 'Sample Gym A',
      referenceDate: REF_DATE,
    });

    expect(data.settings.general.timeZone).toBe('Africa/Addis_Ababa');
    expect(data.settings.attendance.qrRefreshSeconds).toBe(30);
    expect(data.settings.attendance.duplicateWindowSeconds).toBe(60);
    expect(data.settings.attendance.inactiveFollowUpDays).toBe(14);
    expect(data.settings.membership.expiringSoonDays).toBe(7);
    expect(data.settings.membership.gracePeriodDays).toBe(3);
    expect(data.settings.notifications.appointmentReminderHours).toBe(24);
    expect(hasGymSettingsErrors(validateGymSettings(data.settings))).toBe(false);
  });

  it('validates names, emails, timezones, and numeric bounds', async () => {
    const data = await getManagerGymSettingsData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });

    const invalid = {
      ...data.settings,
      general: {
        ...data.settings.general,
        internalName: '  ',
        internalEmail: 'bad-email',
        timeZone: 'Invalid/Zone',
      },
      membership: { ...data.settings.membership, expiringSoonDays: 0, gracePeriodDays: -1 },
      attendance: {
        ...data.settings.attendance,
        qrRefreshSeconds: 5,
        duplicateWindowSeconds: 500,
        inactiveFollowUpDays: 1,
      },
      notifications: {
        ...data.settings.notifications,
        appointmentReminderHours: 100,
      },
    };

    const errors = validateGymSettings(invalid);
    expect(errors.internalName).toBeTruthy();
    expect(errors.internalEmail).toBeTruthy();
    expect(errors.timeZone).toBeTruthy();
    expect(errors.expiringSoonDays).toBeTruthy();
    expect(errors.gracePeriodDays).toBeTruthy();
    expect(errors.qrRefreshSeconds).toBeTruthy();
    expect(errors.duplicateWindowSeconds).toBeTruthy();
    expect(errors.inactiveFollowUpDays).toBeTruthy();
    expect(errors.appointmentReminderHours).toBeTruthy();
    expect(areGymSettingsEqual(data.settings, invalid)).toBe(false);
  });

  it('saves settings strictly scoped per gym', async () => {
    const gymA = await getManagerGymSettingsData({ gymId: 'mock-gym-a', referenceDate: REF_DATE });
    const gymB = await getManagerGymSettingsData({ gymId: 'mock-gym-b', referenceDate: REF_DATE });

    const nextA = {
      ...gymA.settings,
      attendance: {
        ...gymA.settings.attendance,
        qrRefreshSeconds: 45,
        duplicateWindowSeconds: 90,
      },
      notifications: {
        ...gymA.settings.notifications,
        telegramChannelEnabled: false,
      },
    };

    const saved = await saveManagerGymSettings(
      { gymId: 'mock-gym-a', referenceDate: REF_DATE },
      nextA
    );
    expect(saved.ok).toBe(true);

    const reloadedA = await getManagerGymSettingsData({
      gymId: 'mock-gym-a',
      referenceDate: REF_DATE,
    });
    const reloadedB = await getManagerGymSettingsData({
      gymId: 'mock-gym-b',
      referenceDate: REF_DATE,
    });

    expect(reloadedA.settings.attendance.qrRefreshSeconds).toBe(45);
    expect(reloadedA.settings.notifications.telegramChannelEnabled).toBe(false);
    expect(reloadedB.settings.attendance.qrRefreshSeconds).toBe(
      gymB.settings.attendance.qrRefreshSeconds
    );
    expect(reloadedB.settings.notifications.telegramChannelEnabled).toBe(true);
  });
});
