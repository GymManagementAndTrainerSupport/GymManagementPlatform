import type { Locale } from '@/shared/i18n/config';
import {
  PortalStatCardsGrid,
  type PortalStatCardItem,
} from '@/shared/layout/portal/portal-stat-cards';
import { CalendarIcon, CreditCardIcon, QrCodeIcon, UsersIcon } from '@/shared/ui/icons';
import type { DeskDashboardStats } from '../types/desk-dashboard.types';

export function DeskOverviewCards({
  locale,
  stats,
}: {
  locale: Locale;
  stats: DeskDashboardStats;
}) {
  const cards: PortalStatCardItem[] = [
    {
      key: 'todays-check-ins',
      label: "Today's Check-ins",
      value: stats.todaysCheckInsCount,
      subtitle: 'Recorded today',
      href: `/${locale}/desk/check-in?tab=feed`,
      icon: QrCodeIcon,
    },
    {
      key: 'active-members',
      label: 'Active Members',
      value: stats.activeMembersCount,
      subtitle: 'Valid memberships',
      href: `/${locale}/desk/members?tab=directory`,
      icon: UsersIcon,
    },
    {
      key: 'todays-appointments',
      label: "Today's Appointments",
      value: stats.todaysAppointmentsCount,
      subtitle: 'Scheduled today',
      href: `/${locale}/desk/appointments?tab=overview`,
      icon: CalendarIcon,
    },
    {
      key: 'pending-memberships',
      label: 'Pending Memberships',
      value: stats.pendingMembershipsCount,
      subtitle: 'Awaiting payment confirmation',
      href: `/${locale}/desk/sales-payments?tab=cash`,
      icon: CreditCardIcon,
    },
  ];

  return <PortalStatCardsGrid items={cards} />;
}
