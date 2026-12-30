import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import {
  ManagerGymSettingsUnavailableError,
  getManagerGymSettingsData,
} from '../services/manager-settings.service';
import type { ManagerGymSettingsData } from '../types/manager-settings.types';
import { ManagerSettingsWorkspace } from './manager-settings-workspace';

export async function ManagerSettingsContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let data: ManagerGymSettingsData;
  try {
    data = await getManagerGymSettingsData({
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof ManagerGymSettingsUnavailableError
        ? error.message
        : 'Something went wrong while loading gym settings. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load gym settings" message={message} />
      </div>
    );
  }

  return <ManagerSettingsWorkspace locale={locale} data={data} />;
}

export function ManagerSettingsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading gym settings"
      className="mx-auto max-w-3xl space-y-6 py-1 sm:py-2"
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-4">
        <div className="h-6 w-36 animate-pulse bg-white/15" />
        <div className="h-9 w-28 animate-pulse bg-white/20" />
      </div>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="space-y-3 border-t border-white/10 pt-6 first:border-t-0">
          <div className="h-5 w-44 animate-pulse bg-white/15" />
          <div className="h-4 w-72 animate-pulse bg-white/10" />
          <div className="h-10 w-full animate-pulse bg-white/10" />
        </div>
      ))}
    </div>
  );
}
