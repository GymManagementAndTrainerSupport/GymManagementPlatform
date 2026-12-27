import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { PortalWelcomeHeader } from '@/shared/layout/portal/portal-welcome-header';
import {
  getMemberDashboardData,
  MemberDashboardUnavailableError,
} from '../services/member-dashboard.service';
import type { MemberDashboardData } from '../types/member-dashboard.types';
import { MembershipSummaryCard } from './membership-summary-card';
import { RecentProgressCard } from './recent-progress-card';
import { UpcomingScheduleCard } from './upcoming-schedule-card';
import { WorkoutOverviewCard } from './workout-overview-card';

export function MemberDashboardView({
  locale,
  data,
}: {
  locale: Locale;
  data: MemberDashboardData;
}) {
  return (
    <div className="py-1 sm:py-2">
      <PortalWelcomeHeader
        fullName={data.member.fullName}
        referenceDateIso={data.generatedAt}
        subtitle="Here's your membership and training overview."
        fallbackName="Member"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MembershipSummaryCard locale={locale} membership={data.membership} />
        <WorkoutOverviewCard locale={locale} workoutPlan={data.activeWorkoutPlan} />
        <UpcomingScheduleCard locale={locale} appointment={data.nextAppointment} />
      </div>

      <RecentProgressCard locale={locale} progress={data.recentProgress} />
    </div>
  );
}

export async function MemberDashboardContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data: MemberDashboardData;
  try {
    data = await getMemberDashboardData({
      memberId: session.user.id,
      memberName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof MemberDashboardUnavailableError
        ? error.message
        : 'Something went wrong while loading your member dashboard. Please try again.';
    return <PortalErrorState title="Unable to load Member Dashboard" message={message} />;
  }

  return <MemberDashboardView locale={locale} data={data} />;
}
