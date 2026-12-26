import {
  APPOINTMENT_STATUS_META,
  type AppointmentStatus,
} from '@/shared/utils/appointment-meta';

/**
 * Shared appointment status pill indicator reused across Trainer Schedule and Member Appointments.
 */
export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const meta = APPOINTMENT_STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-2 text-xs whitespace-nowrap ${meta.textClass}`}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
