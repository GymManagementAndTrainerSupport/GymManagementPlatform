import type { Locale } from '@/shared/i18n/config';
import {
  PortalStatCardsGrid,
  type PortalStatCardItem,
} from '@/shared/layout/portal/portal-stat-cards';
import { BellIcon, CalendarIcon, ClipboardListIcon, UsersIcon } from '@/shared/ui/icons';
import type { TrainerDashboardStats } from '../types/trainer-dashboard.types';

export function OverviewCards({ locale, stats }: { locale: Locale; stats: TrainerDashboardStats }) {
  const cards: PortalStatCardItem[] = [
    {
      key: 'assigned-members',
      label: 'Assigned Members',
      value: stats.assignedMembersCount,
      subtitle: 'Active clients',
      href: `/${locale}/trainer/members`,
      icon: UsersIcon,
    },
    {
      key: 'todays-appointments',
      label: "Today's Appointments",
      value: stats.todaysAppointmentsCount,
      subtitle: 'Scheduled today',
      href: `/${locale}/trainer/schedule?tab=appointments`,
      icon: CalendarIcon,
    },
    {
      key: 'pending-reviews',
      label: 'Pending Plan Reviews',
      value: stats.pendingPlanReviewsCount,
      subtitle: 'Awaiting your review',
      href: `/${locale}/trainer/training-plans?tab=draft-review`,
      icon: ClipboardListIcon,
    },
    {
      key: 'open-follow-ups',
      label: 'Open Follow-ups',
      value: stats.openFollowUpsCount,
      subtitle: 'Require attention',
      href: `/${locale}/trainer/notes-followups?tab=reminders`,
      icon: BellIcon,
    },
  ];

  return <PortalStatCardsGrid items={cards} />;
}
