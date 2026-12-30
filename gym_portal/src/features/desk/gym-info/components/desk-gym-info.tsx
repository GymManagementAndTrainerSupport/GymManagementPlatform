import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { PortalTableSkeleton } from '@/shared/layout/portal/portal-table-parts';
import {
  DeskGymInfoUnavailableError,
  getDeskGymInformation,
} from '../services/desk-gym-info.service';
import type { DeskGymInformationData } from '../types/desk-gym-info.types';
import { DeskGymInfoView } from './desk-gym-info-view';

export async function DeskGymInfoContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let data: DeskGymInformationData;
  try {
    data = await getDeskGymInformation({
      receptionistId: session.user.id,
      receptionistName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof DeskGymInfoUnavailableError
        ? error.message
        : 'Something went wrong while loading gym and branch information. Please try again.';
    return (
      <div className="py-1 sm:py-2">
        <h2 className={`${portalPageTitle} mb-6`}>Gym Information</h2>
        <PortalErrorState title="Unable to load gym information" message={message} />
      </div>
    );
  }

  return <DeskGymInfoView data={data} />;
}

export function DeskGymInfoSkeleton() {
  return <PortalTableSkeleton ariaLabel="Loading gym and branch information" />;
}
