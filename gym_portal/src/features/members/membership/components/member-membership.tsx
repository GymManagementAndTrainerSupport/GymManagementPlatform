import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import {
  getMemberMembershipPageData,
  MembershipUnavailableError,
} from '../services/membership.service';
import { MemberMembershipWorkspace } from './member-membership-workspace';

export function MemberMembershipSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading my membership" className="space-y-6 py-1 sm:py-2">
      <div className="space-y-2">
        <div className="h-9 w-56 animate-pulse rounded bg-white/20" />
        <div className="h-4 w-80 animate-pulse rounded bg-white/10" />
      </div>

      <div className="h-64 animate-pulse rounded-xl border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-56 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-72 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
    </div>
  );
}

export async function MemberMembershipContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data;
  try {
    data = await getMemberMembershipPageData({
      memberId: session.user.id,
      memberName: session.user.fullName,
      memberAvatarUrl: session.user.avatarUrl,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof MembershipUnavailableError
        ? error.message
        : 'Something went wrong while loading your membership details. Please try again.';
    return <PortalErrorState title="Unable to load My Membership" message={message} />;
  }

  return <MemberMembershipWorkspace locale={locale} initialData={data} />;
}
