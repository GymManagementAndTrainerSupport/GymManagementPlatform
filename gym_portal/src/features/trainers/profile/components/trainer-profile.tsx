import dynamic from 'next/dynamic';
import Link from 'next/link';
import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { AlertCircleIcon, CloseIcon } from '@/shared/ui/icons';
import { resolveProfileSection } from '../lib/profile-rules';
import {
  getTrainerProfileData,
  TrainerProfileUnavailableError,
} from '../services/trainer-profile.service';

const TrainerProfileModal = dynamic(
  () => import('./trainer-profile-modal').then((mod) => mod.TrainerProfileModal),
  { loading: () => <TrainerProfileModalSkeleton /> }
);

function ProfileUnavailableDialog({
  locale,
  message,
  closeHref,
}: {
  locale: Locale;
  message: string;
  closeHref?: string;
}) {
  const target = closeHref ?? `/${locale}/trainer/dashboard`;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trainer profile unavailable"
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="border-t-brand-400 w-full max-w-md border border-t-2 border-white/15 bg-zinc-950 p-6 text-center text-white shadow-2xl">
        <div className="flex justify-end">
          <Link
            href={target}
            aria-label="Close"
            className="grid size-8 place-items-center text-white/65 hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="size-4" />
          </Link>
        </div>
        <span className="mx-auto grid size-11 place-items-center border border-rose-300/40 bg-rose-500/20 text-rose-200">
          <AlertCircleIcon className="size-5" />
        </span>
        <h2 className="mt-4 text-base font-semibold">Unable to load your profile</h2>
        <p className="mt-1.5 text-sm text-white/75">{message}</p>
        <div className="mt-5 flex justify-center">
          <Link
            href={target}
            className="bg-brand-400 hover:bg-brand-300 inline-flex h-9 items-center px-4 text-xs font-semibold text-black"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Server loader for the vertically oriented Trainer – My Profile modal.
 */
export async function TrainerProfileDialog({
  locale,
  section,
  closeHref,
}: {
  locale: Locale;
  section?: string | null;
  closeHref?: string;
}) {
  await connection();
  const session = await requirePortalSession(locale, 'trainer');
  const ctx = {
    trainerId: session.user.id,
    gymId: session.gym?.id,
    gymName: session.gym?.name ?? null,
    sessionFullName: session.user.fullName,
    sessionAvatarUrl: session.user.avatarUrl,
  };

  let data;
  try {
    data = await getTrainerProfileData(ctx);
  } catch (error) {
    return (
      <ProfileUnavailableDialog
        locale={locale}
        closeHref={closeHref}
        message={
          error instanceof TrainerProfileUnavailableError
            ? error.message
            : 'Something went wrong while loading your profile. Please try again.'
        }
      />
    );
  }

  return (
    <TrainerProfileModal
      locale={locale}
      initialData={data}
      initialSection={resolveProfileSection(section)}
      closeHref={closeHref}
    />
  );
}

export function TrainerProfileModalSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading profile"
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex h-[min(86dvh,42rem)] w-full max-w-[24rem] flex-col rounded-lg border border-white/10 bg-zinc-950 p-6">
        <div className="mx-auto mt-3 size-20 animate-pulse rounded-full bg-white/10" />
        <div className="mx-auto mt-4 h-6 w-44 animate-pulse bg-white/15" />
        <div className="mx-auto mt-2 h-4 w-52 animate-pulse bg-white/10" />
        <div className="mt-8 space-y-3">
          <div className="h-14 animate-pulse bg-white/10" />
          <div className="h-14 animate-pulse bg-white/10" />
          <div className="h-14 animate-pulse bg-white/10" />
          <div className="h-14 animate-pulse bg-white/10" />
          <div className="h-14 animate-pulse bg-white/10" />
        </div>
      </div>
    </div>
  );
}
