export interface GeneralGymSettings {
  internalName: string;
  internalPhone: string;
  internalEmail: string;
  /** IANA timezone used for "today" and daily reports (FR-GYM-11). */
  timeZone: string;
}

export interface MembershipRuleSettings {
  /** Send automated pre-expiry reminders (3, 2, 1 days before expiry). */
  expiryRemindersEnabled: boolean;
  /** Days before expiry used to highlight expiring-soon members in follow-ups (FR-RPT-12). */
  expiringSoonDays: number;
  /** Days after expiry before an unrenewed membership is treated as expired (0 = no grace period). */
  gracePeriodDays: number;
  /** Require a written reason when cancelling a membership (FR-MEM-10). */
  requireCancellationReason: boolean;
}

export interface AttendanceSettings {
  /** Branch display QR rotation interval in seconds (FR-ATT-01, default 30s). */
  qrRefreshSeconds: number;
  /** Window in seconds during which repeat check-ins return the first record (FR-ATT-07, default 60s). */
  duplicateWindowSeconds: number;
  /** Days without a check-in before flagging a member for follow-up (FR-RPT-12, default 14 days). */
  inactiveFollowUpDays: number;
  /** Allow receptionists to perform manual member-code check-ins (FR-ATT-04). */
  allowManualCodeCheckIn: boolean;
}

export interface NotificationSettings {
  // Delivery channels (FR-NOT-08, FR-NOT-10 — in-app is always enabled).
  emailChannelEnabled: boolean;
  telegramChannelEnabled: boolean;
  // Event toggles (FR-NOT-06, FR-NOT-11, SRS expiry/renewal flow).
  expiryAndRenewalRemindersEnabled: boolean;
  appointmentNotificationsEnabled: boolean;
  /** Hours before an appointment starts to remind trainer and member (FR-NOT-11, default 24h). */
  appointmentReminderHours: number;
  paymentAndVoidNoticesEnabled: boolean;
}

export interface ManagerGymSettings {
  general: GeneralGymSettings;
  membership: MembershipRuleSettings;
  attendance: AttendanceSettings;
  notifications: NotificationSettings;
}

export interface ManagerGymSettingsData {
  gym: { id: string; name: string };
  settings: ManagerGymSettings;
  updatedAt: string;
  source: 'mock' | 'api';
}

export interface GymSettingsFieldErrors {
  internalName?: string;
  internalEmail?: string;
  timeZone?: string;
  expiringSoonDays?: string;
  gracePeriodDays?: string;
  qrRefreshSeconds?: string;
  duplicateWindowSeconds?: string;
  inactiveFollowUpDays?: string;
  appointmentReminderHours?: string;
}

export type SaveGymSettingsResult =
  | {
      ok: true;
      settings: ManagerGymSettings;
      updatedAt: string;
      source: 'mock' | 'api';
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: GymSettingsFieldErrors;
    };
