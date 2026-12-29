import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalGlassPanel, portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { DeskCheckInUnavailableError, getDeskCheckInData } from '../services/desk-check-in.service';
import type { DeskCheckInPageData } from '../types/desk-check-in.types';
import { DeskCheckInWorkspace } from './desk-check-in-workspace';

export async function DeskCheckInContent({
  locale,
  initialTab,
  initialCode,
}: {
  locale: Locale;
  initialTab?: string;
  initialCode?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskCheckInPageData;
  try {
    data = await getDeskCheckInData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof DeskCheckInUnavailableError
        ? error.message
        : 'Something went wrong while loading check-in tools. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Check-in</h2>
        <PortalErrorState title="Unable to load Check-in" message={message} />
      </div>
    );
  }

  return (
    <DeskCheckInWorkspace
      locale={locale}
      initialData={data}
      initialTab={initialTab}
      initialCode={initialCode}
    />
  );
}

export function DeskCheckInSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Check-in workspace"
      className="space-y-4 py-1 sm:py-2"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-9 w-36 animate-pulse bg-white/15" />
        <div className="h-9 w-44 animate-pulse bg-white/10" />
      </div>
      <div className={`${portalGlassPanel} mx-auto h-80 max-w-xl animate-pulse`} />
      <div className="mx-auto flex max-w-xl gap-2">
        <div className="h-10 flex-1 animate-pulse bg-white/10" />
        <div className="h-10 w-36 animate-pulse bg-white/10" />
      </div>
      <div className={`${portalGlassPanel} h-48 animate-pulse`} />
    </div>
  );
}
