import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import {
  getMemberTrainingPageData,
  MemberTrainingUnavailableError,
} from '../services/member-training.service';
import { MemberTrainingWorkspace } from './member-training-workspace';

export function MemberTrainingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading my training" className="space-y-6 py-1 sm:py-2">
      <div className="h-48 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-44 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
      <div className="h-96 animate-pulse rounded border border-white/20 bg-white/10 backdrop-blur-md" />
    </div>
  );
}

export async function MemberTrainingContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data;
  try {
    data = await getMemberTrainingPageData({
      memberId: session.user.id,
      gymId: session.gym?.id,
    });
  } catch (error) {
    const message =
      error instanceof MemberTrainingUnavailableError
        ? error.message
        : 'Something went wrong while loading your training plan. Please try again.';
    return <PortalErrorState title="Unable to load My Training" message={message} />;
  }

  return <MemberTrainingWorkspace locale={locale} initialData={data} />;
}
