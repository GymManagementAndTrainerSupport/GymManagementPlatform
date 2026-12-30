import type { Locale } from '@/shared/i18n/config';
import {
  PortalStatCardsGrid,
  type PortalStatCardItem,
} from '@/shared/layout/portal/portal-stat-cards';
import { CalendarIcon, DumbbellIcon, UserCheckIcon, UsersIcon } from '@/shared/ui/icons';
import type { ManagerDashboardStats } from '../types/manager-dashboard.types';

export function ManagerOverviewCards({
  locale,
  stats,
}: {
  locale: Locale;
  stats: ManagerDashboardStats;
}) {
  const cards: PortalStatCardItem[] = [
    {
      key: 'total-members',
      label: 'Total Members',
      value: stats.totalMembersCount,
      subtitle: 'Registered in this gym',
      href: `/${locale}/manager/members?tab=directory`,
      icon: UsersIcon,
    },
    {
      key: 'active-memberships',
      label: 'Active Memberships',
      value: stats.activeMembershipsCount,
      subtitle: 'Currently active plans',
      href: `/${locale}/manager/members?tab=memberships`,
      icon: UserCheckIcon,
    },
    {
      key: 'total-trainers',
      label: 'Total Trainers',
      value: stats.totalTrainersCount,
      subtitle: 'Assigned to this gym',
      href: `/${locale}/manager/staff?tab=trainers`,
      icon: DumbbellIcon,
    },
    {
      key: 'todays-appointments',
      label: "Today's Appointments",
      value: stats.todaysAppointmentsCount,
      subtitle: 'Scheduled today',
      href: `/${locale}/manager/appointments?tab=overview`,
      icon: CalendarIcon,
    },
  ];

  return <PortalStatCardsGrid items={cards} />;
}
