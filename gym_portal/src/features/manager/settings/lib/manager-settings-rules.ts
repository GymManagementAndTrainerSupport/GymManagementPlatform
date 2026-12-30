import type { GymSettingsFieldErrors, ManagerGymSettings } from '../types/manager-settings.types';

export const SUPPORTED_TIMEZONES: readonly { value: string; label: string }[] = [
  { value: 'Africa/Addis_Ababa', label: 'Africa/Addis_Ababa (EAT, UTC+3)' },
  { value: 'Africa/Nairobi', label: 'Africa/Nairobi (EAT, UTC+3)' },
  { value: 'Africa/Cairo', label: 'Africa/Cairo (EET, UTC+2)' },
  { value: 'UTC', label: 'UTC' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function areGymSettingsEqual(a: ManagerGymSettings, b: ManagerGymSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function validateGymSettings(settings: ManagerGymSettings): GymSettingsFieldErrors {
  const errors: GymSettingsFieldErrors = {};

  if (!settings.general.internalName.trim()) {
    errors.internalName = 'Internal gym name is required.';
  } else if (settings.general.internalName.trim().length > 80) {
    errors.internalName = 'Internal gym name must be 80 characters or fewer.';
  }

  if (
    settings.general.internalEmail.trim() &&
    !EMAIL_PATTERN.test(settings.general.internalEmail.trim())
  ) {
    errors.internalEmail = 'Enter a valid email address.';
  }

  if (!SUPPORTED_TIMEZONES.some((tz) => tz.value === settings.general.timeZone)) {
    errors.timeZone = 'Select a supported timezone.';
  }

  const expiring = settings.membership.expiringSoonDays;
  if (!Number.isInteger(expiring) || expiring < 1 || expiring > 30) {
    errors.expiringSoonDays = 'Enter a whole number between 1 and 30 days.';
  }

  const grace = settings.membership.gracePeriodDays;
  if (!Number.isInteger(grace) || grace < 0 || grace > 30) {
    errors.gracePeriodDays = 'Enter a whole number between 0 and 30 days.';
  }

  const qrRefresh = settings.attendance.qrRefreshSeconds;
  if (!Number.isInteger(qrRefresh) || qrRefresh < 15 || qrRefresh > 120) {
    errors.qrRefreshSeconds = 'QR refresh interval must be between 15 and 120 seconds.';
  }

  const dupWindow = settings.attendance.duplicateWindowSeconds;
  if (!Number.isInteger(dupWindow) || dupWindow < 30 || dupWindow > 300) {
    errors.duplicateWindowSeconds = 'Duplicate check-in window must be between 30 and 300 seconds.';
  }

  const inactiveDays = settings.attendance.inactiveFollowUpDays;
  if (!Number.isInteger(inactiveDays) || inactiveDays < 3 || inactiveDays > 90) {
    errors.inactiveFollowUpDays = 'Inactive follow-up threshold must be between 3 and 90 days.';
  }

  const apptHours = settings.notifications.appointmentReminderHours;
  if (!Number.isInteger(apptHours) || apptHours < 1 || apptHours > 72) {
    errors.appointmentReminderHours = 'Reminder lead time must be between 1 and 72 hours.';
  }

  return errors;
}

export function hasGymSettingsErrors(errors: GymSettingsFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
