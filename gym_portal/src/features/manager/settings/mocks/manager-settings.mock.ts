// Development mock persistence for Manager Gym Settings.
// Keeps per-gym operational settings across hot reloads on globalThis until backend APIs exist.
import type { ManagerGymSettings, ManagerGymSettingsData } from '../types/manager-settings.types';

interface StoredSettingsEntry {
  settings: ManagerGymSettings;
  updatedAt: string;
}

const settingsStore: Map<string, StoredSettingsEntry> = ((
  globalThis as { __mockManagerGymSettings?: Map<string, StoredSettingsEntry> }
).__mockManagerGymSettings ??= new Map());

function defaultSettings(gymId: string, gymName: string): ManagerGymSettings {
  const isSecondary = gymId === 'mock-gym-b';
  return {
    general: {
      internalName: gymName,
      internalPhone: isSecondary ? '0115501122' : '0116624410',
      internalEmail: isSecondary ? 'ops@samplegymb.example' : 'ops@samplegyma.example',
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
}

function cloneSettings(settings: ManagerGymSettings): ManagerGymSettings {
  return {
    general: { ...settings.general },
    membership: { ...settings.membership },
    attendance: { ...settings.attendance },
    notifications: { ...settings.notifications },
  };
}

export function createMockManagerGymSettingsData(options: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): ManagerGymSettingsData {
  const now = options.referenceDate ?? new Date();
  const gymId = options.gymId ?? 'mock-gym-a';
  const gymName = options.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A');

  let entry = settingsStore.get(gymId);
  if (!entry) {
    entry = {
      settings: defaultSettings(gymId, gymName),
      updatedAt: now.toISOString(),
    };
    settingsStore.set(gymId, entry);
  }

  return {
    gym: { id: gymId, name: gymName },
    settings: cloneSettings(entry.settings),
    updatedAt: entry.updatedAt,
    source: 'mock',
  };
}

export function saveMockManagerGymSettings(
  gymId: string,
  settings: ManagerGymSettings,
  savedAt: string
): ManagerGymSettings {
  const stored = cloneSettings(settings);
  settingsStore.set(gymId, { settings: stored, updatedAt: savedAt });
  return cloneSettings(stored);
}

export function resetMockManagerGymSettingsForTest(): void {
  settingsStore.clear();
}
