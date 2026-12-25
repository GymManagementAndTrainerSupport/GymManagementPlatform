import { AlertCircleIcon } from '@/shared/ui/icons';
import { PortalRetryButton } from './portal-retry-button';
import { portalGlassPanel } from './portal-styles';

/**
 * Shared accessible alert panel for portal server-data errors with a retry action.
 */
export function PortalErrorState({
  title,
  message,
  retryLabel,
}: {
  title: string;
  message: string;
  retryLabel?: string;
}) {
  return (
    <section
      role="alert"
      className={`${portalGlassPanel} rounded border-rose-300/40 p-6 text-center sm:p-10`}
    >
      <div className="mx-auto grid size-11 place-items-center rounded border border-rose-300/40 bg-rose-500/20 text-rose-200">
        <AlertCircleIcon className="size-5" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-white">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">{message}</p>
      <div className="mt-5 flex justify-center">
        <PortalRetryButton label={retryLabel} />
      </div>
    </section>
  );
}
