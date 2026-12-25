import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { portalInteractiveCard } from '@/shared/layout/portal/portal-styles';
import {
  BellIcon,
  CalendarIcon,
  ClipboardListIcon,
  UsersIcon,
  type IconComponent,
} from '@/shared/ui/icons';
import type { TrainerDashboardStats } from '../types/trainer-dashboard.types';

type StatCardDef = {
  key: string;
  label: string;
  value: number;
  subtitle: string;
  href: string;
  icon: IconComponent;
};

export function OverviewCards({
  locale,
  stats,
}: {
  locale: Locale;
  stats: TrainerDashboardStats;
}) {
  const cards: StatCardDef[] = [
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

  return (
    <section aria-label="Overview statistics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.key}
            href={card.href}
            className={`${portalInteractiveCard} flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium tracking-[0.04em] text-white/80 uppercase">
                {card.label}
              </p>
              <Icon className="size-4 shrink-0 text-white/70" />
            </div>

            <div className="mt-4">
              <p className="text-3xl font-semibold tracking-tight text-white tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-white/70">{card.subtitle}</p>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
