'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, CheckIcon } from '@/shared/ui/icons';
import { saveManagerGymSettingsAction } from '../actions';
import {
  areGymSettingsEqual,
  hasGymSettingsErrors,
  validateGymSettings,
} from '../lib/manager-settings-rules';
import type {
  GymSettingsFieldErrors,
  ManagerGymSettings,
  ManagerGymSettingsData,
} from '../types/manager-settings.types';
import { SettingToggleRow, SettingsSection } from './setting-controls';

const LABEL_CLASS =
  'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/65 uppercase';

export function ManagerSettingsWorkspace({
  locale,
  data,
}: {
  locale: Locale;
  data: ManagerGymSettingsData;
}) {
  const [savedSettings, setSavedSettings] = useState<ManagerGymSettings>(data.settings);
  const [draft, setDraft] = useState<ManagerGymSettings>(data.settings);
  const [errors, setErrors] = useState<GymSettingsFieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const isDirty = useMemo(() => !areGymSettingsEqual(savedSettings, draft), [savedSettings, draft]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const updateSection = <K extends keyof ManagerGymSettings>(
    section: K,
    patch: Partial<ManagerGymSettings[K]>
  ) => {
    setDraft((prev) => ({
      ...prev,
      [section]: { ...prev[section], ...patch },
    }));
    setNotice(null);
    setSubmitError(null);
  };

  const handleReset = () => {
    setDraft(savedSettings);
    setErrors({});
    setNotice(null);
    setSubmitError(null);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const validationErrors = validateGymSettings(draft);
    if (hasGymSettingsErrors(validationErrors)) {
      setErrors(validationErrors);
      setSubmitError('Please fix the highlighted settings before saving.');
      setNotice(null);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setNotice(null);

    startSaving(async () => {
      const result = await saveManagerGymSettingsAction(locale, draft);
      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setSubmitError(result.message);
        return;
      }

      setSavedSettings(result.settings);
      setDraft(result.settings);
      setNotice('Gym settings saved.');
    });
  };

  return (
    <form onSubmit={handleSave} noValidate className="mx-auto max-w-3xl space-y-6 py-1 sm:py-2">
      {/* Compact sticky save/reset bar */}
      <div className="sticky top-0 z-20 -mx-1 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-zinc-950/90 px-1 py-3 backdrop-blur-md">
        <div className="text-xs">
          {saving ? (
            <span className="border border-white/15 bg-white/5 px-2.5 py-1 font-medium text-white/75">
              Saving…
            </span>
          ) : isDirty ? (
            <span className="inline-flex items-center gap-1.5 border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 font-medium text-amber-200">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-400" />
              Unsaved changes
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 border border-white/15 bg-white/5 px-2.5 py-1 font-medium text-white/75">
              <CheckIcon className="text-brand-400 size-3.5" />
              All changes saved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-white/20 bg-black/30 px-3.5 text-xs font-semibold text-white/85 hover:border-white/40 hover:bg-white/10 hover:text-white focus-visible:outline-2 disabled:opacity-50"
            >
              Reset
            </button>
          )}
          <button
            type="submit"
            disabled={saving || !isDirty}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center px-4 text-xs font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {notice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 flex items-center justify-between gap-3 border px-4 py-2.5 text-sm text-white"
        >
          <span className="flex items-center gap-2">
            <CheckIcon className="text-brand-300 size-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 text-xs font-semibold text-white/75 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-sm text-red-100"
        >
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0 text-red-400" />
            {submitError}
          </span>
          <button
            type="button"
            onClick={() => setSubmitError(null)}
            className="shrink-0 text-xs font-semibold text-red-200 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. General Settings */}
      <SettingsSection
        id="settings-general"
        number="01"
        title="General Settings"
        description="Internal gym name and contact details for day-to-day operations."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="settings-internal-name" className={LABEL_CLASS}>
              Internal Gym Name *
            </label>
            <input
              id="settings-internal-name"
              type="text"
              maxLength={80}
              value={draft.general.internalName}
              onChange={(event) => updateSection('general', { internalName: event.target.value })}
              className={`${portalFieldSurface} h-10 w-full px-3 text-sm`}
            />
            {errors.internalName && (
              <p role="alert" className="mt-1 text-xs text-red-300">
                {errors.internalName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="settings-internal-phone" className={LABEL_CLASS}>
              Internal Contact Phone
            </label>
            <input
              id="settings-internal-phone"
              type="tel"
              value={draft.general.internalPhone}
              onChange={(event) => updateSection('general', { internalPhone: event.target.value })}
              className={`${portalFieldSurface} h-10 w-full px-3 text-sm`}
            />
          </div>

          <div>
            <label htmlFor="settings-internal-email" className={LABEL_CLASS}>
              Internal Contact Email
            </label>
            <input
              id="settings-internal-email"
              type="email"
              value={draft.general.internalEmail}
              onChange={(event) => updateSection('general', { internalEmail: event.target.value })}
              className={`${portalFieldSurface} h-10 w-full px-3 text-sm`}
            />
            {errors.internalEmail && (
              <p role="alert" className="mt-1 text-xs text-red-300">
                {errors.internalEmail}
              </p>
            )}
          </div>
        </div>

        <p className="text-xs text-white/50">
          Public branding, description, services, policies, and FAQs are managed separately in{' '}
          <Link href={`/${locale}/manager/website`} className="text-brand-300 hover:underline">
            Gym Website
          </Link>
          .
        </p>
      </SettingsSection>

      {/* 2. Membership Rules */}
      <SettingsSection
        id="settings-membership"
        number="02"
        title="Membership Rules"
        description="Operational reminders and cancellation rules for memberships. Plans and pricing remain in Membership Plans."
      >
        <div className="space-y-4">
          <SettingToggleRow
            id="settings-expiry-reminders"
            label="Automated Expiry Reminders"
            description="Remind members at 3, 2, and 1 days before their membership expires."
            checked={draft.membership.expiryRemindersEnabled}
            onChange={(checked) => updateSection('membership', { expiryRemindersEnabled: checked })}
          />

          <SettingToggleRow
            id="settings-require-cancel-reason"
            label="Require Cancellation Reason"
            description="Managers must record a written reason when cancelling a membership (logged for audit)."
            checked={draft.membership.requireCancellationReason}
            onChange={(checked) =>
              updateSection('membership', { requireCancellationReason: checked })
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-expiring-days" className={LABEL_CLASS}>
                Expiring-Soon Follow-up Window (Days)
              </label>
              <input
                id="settings-expiring-days"
                type="number"
                min={1}
                max={30}
                value={draft.membership.expiringSoonDays}
                onChange={(event) =>
                  updateSection('membership', {
                    expiringSoonDays: Number(event.target.value),
                  })
                }
                className={`${portalFieldSurface} h-10 w-32 px-3 text-sm tabular-nums`}
              />
              <p className="mt-1 text-xs text-white/50">
                Members expiring within this window appear in follow-up lists (default: 7 days).
              </p>
              {errors.expiringSoonDays && (
                <p role="alert" className="mt-1 text-xs text-red-300">
                  {errors.expiringSoonDays}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="settings-grace-days" className={LABEL_CLASS}>
                Grace Period (Days)
              </label>
              <input
                id="settings-grace-days"
                type="number"
                min={0}
                max={30}
                value={draft.membership.gracePeriodDays}
                onChange={(event) =>
                  updateSection('membership', {
                    gracePeriodDays: Number(event.target.value),
                  })
                }
                className={`${portalFieldSurface} h-10 w-32 px-3 text-sm tabular-nums`}
              />
              <p className="mt-1 text-xs text-white/50">
                Extra days after expiry before access stops. Set 0 for no grace period (default: 3
                days).
              </p>
              {errors.gracePeriodDays && (
                <p role="alert" className="mt-1 text-xs text-red-300">
                  {errors.gracePeriodDays}
                </p>
              )}
            </div>
          </div>

          <p className="border-t border-white/10 pt-3 text-xs text-white/50">
            System rule: Renewals automatically start the day after the current active period ends
            so members never lose paid days.
          </p>
        </div>
      </SettingsSection>

      {/* 3. Attendance & Check-in */}
      <SettingsSection
        id="settings-attendance"
        number="03"
        title="Attendance & Check-in"
        description="Validation timings and fallback rules enforced across all branch check-in methods."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="settings-qr-refresh" className={LABEL_CLASS}>
              Branch QR Refresh (Sec)
            </label>
            <input
              id="settings-qr-refresh"
              type="number"
              min={15}
              max={120}
              value={draft.attendance.qrRefreshSeconds}
              onChange={(event) =>
                updateSection('attendance', {
                  qrRefreshSeconds: Number(event.target.value),
                })
              }
              className={`${portalFieldSurface} h-10 w-full px-3 text-sm tabular-nums`}
            />
            <p className="mt-1 text-[11px] text-white/45">Default: 30s</p>
            {errors.qrRefreshSeconds && (
              <p role="alert" className="mt-1 text-xs text-red-300">
                {errors.qrRefreshSeconds}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="settings-dup-window" className={LABEL_CLASS}>
              Duplicate Window (Sec)
            </label>
            <input
              id="settings-dup-window"
              type="number"
              min={30}
              max={300}
              value={draft.attendance.duplicateWindowSeconds}
              onChange={(event) =>
                updateSection('attendance', {
                  duplicateWindowSeconds: Number(event.target.value),
                })
              }
              className={`${portalFieldSurface} h-10 w-full px-3 text-sm tabular-nums`}
            />
            <p className="mt-1 text-[11px] text-white/45">Default: 60s</p>
            {errors.duplicateWindowSeconds && (
              <p role="alert" className="mt-1 text-xs text-red-300">
                {errors.duplicateWindowSeconds}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="settings-inactive-days" className={LABEL_CLASS}>
              Inactive Follow-up (Days)
            </label>
            <input
              id="settings-inactive-days"
              type="number"
              min={3}
              max={90}
              value={draft.attendance.inactiveFollowUpDays}
              onChange={(event) =>
                updateSection('attendance', {
                  inactiveFollowUpDays: Number(event.target.value),
                })
              }
              className={`${portalFieldSurface} h-10 w-full px-3 text-sm tabular-nums`}
            />
            <p className="mt-1 text-[11px] text-white/45">Default: 14 days</p>
            {errors.inactiveFollowUpDays && (
              <p role="alert" className="mt-1 text-xs text-red-300">
                {errors.inactiveFollowUpDays}
              </p>
            )}
          </div>
        </div>

        <SettingToggleRow
          id="settings-manual-checkin"
          label="Allow Manual Member-Code Check-in"
          description="Lets receptionists verify and check members in using their member code as a backup to QR scanning."
          checked={draft.attendance.allowManualCodeCheckIn}
          onChange={(checked) => updateSection('attendance', { allowManualCodeCheckIn: checked })}
        />

        <p className="text-xs text-white/50">
          Validation order is fixed system-wide: valid QR token → gym membership → active today →
          branch access allowed. Member personal QR tokens expire after 60 seconds.
        </p>
      </SettingsSection>

      {/* 4. Notification Preferences */}
      <SettingsSection
        id="settings-notifications"
        number="04"
        title="Notification Preferences"
        description="Delivery channels and operational event notifications supported by the platform."
      >
        <div className="space-y-4">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-white/50 uppercase">
            Delivery Channels
          </p>

          <SettingToggleRow
            id="settings-channel-inapp"
            label="In-App Notifications"
            description="Stored in each user’s notification history and delivered in real time."
            checked={true}
            disabled={true}
            badge="Always on"
            onChange={() => {}}
          />

          <SettingToggleRow
            id="settings-channel-email"
            label="Email Delivery"
            description="Allow supported reminders and alerts to be sent via email (users can still opt out individually)."
            checked={draft.notifications.emailChannelEnabled}
            onChange={(checked) => updateSection('notifications', { emailChannelEnabled: checked })}
          />

          <SettingToggleRow
            id="settings-channel-telegram"
            label="Telegram Delivery"
            description="Allow linked members to receive reminders and alerts through the gym Telegram bot."
            checked={draft.notifications.telegramChannelEnabled}
            onChange={(checked) =>
              updateSection('notifications', { telegramChannelEnabled: checked })
            }
          />
        </div>

        <div className="space-y-4 border-t border-white/10 pt-5">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-white/50 uppercase">
            Notification Events
          </p>

          <SettingToggleRow
            id="settings-event-expiry"
            label="Membership Expiry & Renewal Reminders"
            description="Notify members ahead of expiry and confirm renewal schedules."
            checked={draft.notifications.expiryAndRenewalRemindersEnabled}
            onChange={(checked) =>
              updateSection('notifications', { expiryAndRenewalRemindersEnabled: checked })
            }
          />

          <SettingToggleRow
            id="settings-event-appointments"
            label="Appointment Notifications"
            description="Notify trainers and members when appointments are booked, confirmed, declined, or cancelled."
            checked={draft.notifications.appointmentNotificationsEnabled}
            onChange={(checked) =>
              updateSection('notifications', { appointmentNotificationsEnabled: checked })
            }
          />

          {draft.notifications.appointmentNotificationsEnabled && (
            <div className="max-w-xs pl-1">
              <label htmlFor="settings-appt-hours" className={LABEL_CLASS}>
                Appointment Reminder Lead Time (Hours)
              </label>
              <input
                id="settings-appt-hours"
                type="number"
                min={1}
                max={72}
                value={draft.notifications.appointmentReminderHours}
                onChange={(event) =>
                  updateSection('notifications', {
                    appointmentReminderHours: Number(event.target.value),
                  })
                }
                className={`${portalFieldSurface} h-10 w-32 px-3 text-sm tabular-nums`}
              />
              <p className="mt-1 text-xs text-white/50">Default: 24 hours before start.</p>
              {errors.appointmentReminderHours && (
                <p role="alert" className="mt-1 text-xs text-red-300">
                  {errors.appointmentReminderHours}
                </p>
              )}
            </div>
          )}

          <SettingToggleRow
            id="settings-event-payments"
            label="Payment & Void Notices"
            description="Notify relevant staff and members about recorded payments, subscription changes, and payment voids."
            checked={draft.notifications.paymentAndVoidNoticesEnabled}
            onChange={(checked) =>
              updateSection('notifications', { paymentAndVoidNoticesEnabled: checked })
            }
          />
        </div>
      </SettingsSection>
    </form>
  );
}
