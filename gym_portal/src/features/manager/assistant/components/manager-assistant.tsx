import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import {
  ManagerAssistantUnavailableError,
  getManagerAssistantData,
} from '../services/manager-assistant.service';
import type { ManagerAssistantData } from '../types/manager-assistant.types';
import { ManagerAssistantWorkspace } from './manager-assistant-workspace';

export async function ManagerAssistantContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerAssistantData;
  try {
    data = await getManagerAssistantData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerAssistantUnavailableError
        ? error.message
        : 'Something went wrong while loading the Business Assistant. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load Business Assistant" message={message} />
      </div>
    );
  }

  return <ManagerAssistantWorkspace data={data} />;
}

export function ManagerAssistantSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Business Assistant"
      className="space-y-6 py-1 sm:py-2"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
        <div className="space-y-2">
          <div className="h-6 w-48 animate-pulse bg-white/15" />
          <div className="h-4 w-80 animate-pulse bg-white/10" />
        </div>
        <div className="h-10 w-52 animate-pulse bg-white/10" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className={`${portalGlassPanel} h-52 animate-pulse rounded bg-white/10`}
          />
        ))}
      </div>
    </div>
  );
}
