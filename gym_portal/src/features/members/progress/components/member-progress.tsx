import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import {
  getMemberProgressPageData,
  MemberProgressUnavailableError,
} from '../services/member-progress.service';
import { MemberProgressWorkspace } from './member-progress-workspace';

export function MemberProgressSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading my progress" className="space-y-6 py-1 sm:py-2">
      <div className="h-44 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-20 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-20 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-48 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
    </div>
  );
}

export async function MemberProgressContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data;
  try {
    data = await getMemberProgressPageData({
      memberId: session.user.id,
      memberName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof MemberProgressUnavailableError
        ? error.message
        : 'Something went wrong while loading your progress records. Please try again.';
    return <PortalErrorState title="Unable to load My Progress" message={message} />;
  }

  return <MemberProgressWorkspace locale={locale} initialData={data} />;
}
