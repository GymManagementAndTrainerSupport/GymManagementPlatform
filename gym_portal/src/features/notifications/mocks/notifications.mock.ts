import type { Area } from '@/shared/lib/rbac';
import type {
  NotificationRecord,
  NotificationUserContext,
} from '../types/notifications.types';

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function buildMemberNotifications(ctx: NotificationUserContext): NotificationRecord[] {
  const base = { userId: ctx.userId, area: ctx.area, gymId: ctx.gymId };
  return [
    {
      ...base,
      id: `notif-${ctx.area}-membership-expiry`,
      title: 'Membership Expiring in 2 Days',
      preview: 'Your Gold Monthly plan expires in 2 days.',
      fullMessage:
        'Your Gold Monthly plan expires in 2 days. Renew before expiration to keep QR check-in active.',
      category: 'membership',
      severity: 'warning',
      createdAt: minutesAgoIso(18),
      read: false,
      actionHref: '/member/membership',
      actionLabel: 'View details',
    },
    {
      ...base,
      id: `notif-${ctx.area}-appointment-confirmed`,
      title: 'Appointment Confirmed',
      preview: 'Tomorrow at 9:00 AM with Yonas Trainer.',
      fullMessage:
        'Yonas Trainer confirmed your Strength & Conditioning session for tomorrow at 9:00 AM at Bole Main Studio.',
      category: 'appointment',
      severity: 'success',
      createdAt: minutesAgoIso(95),
      read: false,
      actionHref: '/member/appointments',
      actionLabel: 'View details',
    },
    {
      ...base,
      id: `notif-${ctx.area}-unread-message`,
      title: 'New Message from Yonas Trainer',
      preview: 'Check the updated squat cue before tomorrow’s workout.',
      fullMessage:
        'Yonas Trainer sent a note regarding your left-knee warmup and squat depth for tomorrow.',
      category: 'message',
      severity: 'info',
      createdAt: minutesAgoIso(210),
      read: false,
      actionHref: '/member/messages',
      actionLabel: 'View details',
    },
    {
      ...base,
      id: `notif-${ctx.area}-appointment-reminder-24h`,
      title: 'Session Reminder Tomorrow',
      preview: 'Coaching session tomorrow at 9:00 AM.',
      fullMessage:
        'Reminder: your coaching session starts tomorrow at 9:00 AM. Changes require 6 hours advance notice.',
      category: 'appointment',
      severity: 'info',
      createdAt: minutesAgoIso(480),
      read: false,
    },
    {
      ...base,
      id: `notif-${ctx.area}-workout-logged`,
      title: 'Workout Session Recorded',
      preview: 'Upper Body Push & Core was saved to your log.',
      fullMessage: 'Upper Body Push & Core (5 of 5 exercises) has been recorded.',
      category: 'training',
      severity: 'success',
      createdAt: minutesAgoIso(1_680),
      read: true,
      actionHref: '/member/training',
      actionLabel: 'View details',
    },
  ];
}

function buildTrainerNotifications(ctx: NotificationUserContext): NotificationRecord[] {
  const base = { userId: ctx.userId, area: ctx.area, gymId: ctx.gymId };
  return [
    {
      ...base,
      id: `notif-${ctx.area}-ai-draft-review`,
      title: 'Plan Adjustment Pending Review',
      preview: 'Mekdes Member requested approval on a training load update.',
      fullMessage:
        'Mekdes Member submitted a lower-body load adjustment draft on Lower & Core Strength 4-Day for your review.',
      category: 'training',
      severity: 'warning',
      createdAt: minutesAgoIso(24),
      read: false,
      actionHref: '/trainer/training-plans/ai-drafts',
      actionLabel: 'View details',
    },
    {
      ...base,
      id: `notif-${ctx.area}-followup-reminder`,
      title: 'Follow-up Reminder Due',
      preview: 'Check in with Mekdes Member before tomorrow’s session.',
      fullMessage:
        'Follow up with Mekdes Member regarding left-knee comfort and recent workout completion.',
      category: 'training',
      severity: 'info',
      createdAt: minutesAgoIso(130),
      read: false,
      actionHref: '/trainer/notes-followups',
      actionLabel: 'View details',
    },
    {
      ...base,
      id: `notif-${ctx.area}-appointment-request`,
      title: 'New Appointment Request',
      preview: 'Samuel Kebede requested tomorrow at 11:00 AM.',
      fullMessage:
        'Samuel Kebede requested a 1-hour Mobility Assessment for tomorrow at 11:00 AM.',
      category: 'appointment',
      severity: 'info',
      createdAt: minutesAgoIso(320),
      read: false,
      actionHref: '/trainer/schedule',
      actionLabel: 'View details',
    },
    {
      ...base,
      id: `notif-${ctx.area}-message-history`,
      title: 'New Reply from Dawit Tesfaye',
      preview: 'Confirmed attendance for Friday conditioning.',
      fullMessage: 'Dawit Tesfaye confirmed Friday morning’s conditioning session.',
      category: 'message',
      severity: 'success',
      createdAt: minutesAgoIso(1_440),
      read: true,
      actionHref: '/trainer/messages',
      actionLabel: 'View details',
    },
  ];
}

function buildStaffNotifications(ctx: NotificationUserContext): NotificationRecord[] {
  const base = { userId: ctx.userId, area: ctx.area, gymId: ctx.gymId };
  const areaTitleMap: Record<
    Exclude<Area, 'member' | 'trainer'>,
    NotificationRecord[]
  > = {
    desk: [
      {
        ...base,
        id: 'notif-desk-expiring',
        title: '4 Memberships Expiring Soon',
        preview: '4 member plans expire within the next 3 days.',
        fullMessage:
          'Mekdes Member and 3 others have memberships expiring within 3 days and need renewal follow-up.',
        category: 'membership',
        severity: 'warning',
        createdAt: minutesAgoIso(35),
        read: false,
        actionHref: '/desk/follow-ups',
        actionLabel: 'View details',
      },
      {
        ...base,
        id: 'notif-desk-inquiry',
        title: 'New Website Join Inquiry',
        preview: 'Hanna Bekele submitted a membership inquiry.',
        fullMessage:
          'Hanna Bekele requested evening membership pricing and a tour for Bole Branch.',
        category: 'message',
        severity: 'info',
        createdAt: minutesAgoIso(190),
        read: false,
        actionHref: '/desk/follow-ups',
        actionLabel: 'View details',
      },
    ],
    manager: [
      {
        ...base,
        id: 'notif-manager-expiry-batch',
        title: 'Daily Renewal Summary',
        preview: '12 renewals completed; 4 accounts expiring soon.',
        fullMessage:
          'Sample Gym A recorded 12 renewals this week with 4 memberships entering the 3-day expiry window.',
        category: 'membership',
        severity: 'info',
        createdAt: minutesAgoIso(45),
        read: false,
        actionHref: '/manager/members',
        actionLabel: 'View details',
      },
      {
        ...base,
        id: 'notif-manager-billing',
        title: 'Trainer Assignments Updated',
        preview: '2 new members assigned to Yonas Trainer.',
        fullMessage: 'Two newly registered members were assigned to Yonas Trainer.',
        category: 'system',
        severity: 'success',
        createdAt: minutesAgoIso(640),
        read: true,
      },
    ],
    owner: [
      {
        ...base,
        id: 'notif-owner-subscription',
        title: 'Platform Subscription Active',
        preview: 'Pro Multi-Branch plan renewed through next cycle.',
        fullMessage:
          'Sample Gym A remains active on the Pro Multi-Branch package for the current billing cycle.',
        category: 'billing',
        severity: 'success',
        createdAt: minutesAgoIso(120),
        read: false,
        actionHref: '/owner/subscription',
        actionLabel: 'View details',
      },
    ],
    admin: [
      {
        ...base,
        id: 'notif-admin-gym-approval',
        title: 'Gym Registration Pending Approval',
        preview: 'Apex Addis Fitness is awaiting review.',
        fullMessage:
          'Apex Addis Fitness submitted onboarding details and is waiting for platform administrator approval.',
        category: 'system',
        severity: 'warning',
        createdAt: minutesAgoIso(50),
        read: false,
        actionHref: '/admin/gyms',
        actionLabel: 'View details',
      },
      {
        ...base,
        id: 'notif-admin-payment-status',
        title: 'Subscription Settlement Synced',
        preview: 'Monthly billing reconciliation completed.',
        fullMessage:
          'All simulated platform subscription invoices are reconciled for the current period.',
        category: 'billing',
        severity: 'info',
        createdAt: minutesAgoIso(900),
        read: true,
      },
    ],
  };

  return areaTitleMap[ctx.area as Exclude<Area, 'member' | 'trainer'>] ?? [];
}

/**
 * Generates realistic SRS-aligned initial mock notifications scoped strictly
 * to the authenticated user, portal area, and gym context.
 */
export function createSeedMockNotifications(
  ctx: NotificationUserContext
): NotificationRecord[] {
  if (ctx.area === 'member') return buildMemberNotifications(ctx);
  if (ctx.area === 'trainer') return buildTrainerNotifications(ctx);
  return buildStaffNotifications(ctx);
}
