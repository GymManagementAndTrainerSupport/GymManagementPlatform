import type { WorkoutProgressLog, WorkoutSessionStatus } from '../types/member-progress.types';

const STATUS_LABELS: Record<WorkoutSessionStatus, string> = {
  COMPLETED: 'Completed',
  PARTIAL: 'Partial',
  MISSED: 'Missed',
};

const STATUS_DOTS: Record<WorkoutSessionStatus, string> = {
  COMPLETED: 'bg-brand-400',
  PARTIAL: 'bg-amber-300',
  MISSED: 'bg-rose-400',
};

const fullDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function LogStatus({ status }: { status: WorkoutSessionStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs whitespace-nowrap text-white/85">
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${STATUS_DOTS[status]}`}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

function ExerciseSummary({ log }: { log: WorkoutProgressLog }) {
  if (log.exercises.length === 0) return <span className="text-white/45">—</span>;
  return (
    <ul className="space-y-1 text-xs text-white/80">
      {log.exercises.map((item, idx) => (
        <li key={`${log.id}-ex-${idx}`}>
          <span className="font-semibold text-white">{item.exercise}</span>{' '}
          <span className="text-white/65">
            · {item.setsCompleted} × {item.reps}
            {item.loadKg !== null ? ` @ ${item.loadKg} kg` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Workout completion history and exercise performance logs for the selected member & period. */
export function WorkoutProgress({ workoutLogs }: { workoutLogs: WorkoutProgressLog[] }) {
  return (
    <section
      aria-labelledby="workout-progress-heading"
      className="mb-6 border border-white/15 bg-zinc-900/75 p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 id="workout-progress-heading" className="text-base font-semibold text-white">
            Workout Progress &amp; Logs
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            Session completion history and recorded exercise performance.
          </p>
        </div>
        <span className="text-xs text-white/55">
          {workoutLogs.length} {workoutLogs.length === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {workoutLogs.length === 0 ? (
        <div className="border border-dashed border-white/20 bg-black/30 px-4 py-8 text-center">
          <p className="text-sm font-semibold text-white">No workout logs recorded</p>
          <p className="mt-1 text-xs text-white/60">
            No workout sessions were logged for this member in the selected time period.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto border border-white/15 bg-black/40 md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 bg-black/60 text-[11px] tracking-[0.08em] text-white/70 uppercase">
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Session &amp; Plan
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Exercises Logged
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Duration
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workoutLogs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="px-4 py-3 whitespace-nowrap text-white">
                      {fullDate.format(new Date(log.loggedAt))}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-white">{log.sessionLabel}</p>
                      <p className="mt-0.5 text-xs text-white/55">{log.planTitle}</p>
                      {log.notes && <p className="mt-1 text-xs text-white/60">{log.notes}</p>}
                    </td>
                    <td className="px-3 py-3">
                      <ExerciseSummary log={log} />
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-white/85 tabular-nums">
                      {log.durationMinutes !== null ? `${log.durationMinutes} min` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <LogStatus status={log.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-white/10 border border-white/15 bg-black/40 md:hidden">
            {workoutLogs.map((log) => (
              <li key={log.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">{log.sessionLabel}</p>
                    <p className="text-xs text-white/55">
                      {fullDate.format(new Date(log.loggedAt))} · {log.planTitle}
                    </p>
                  </div>
                  <LogStatus status={log.status} />
                </div>
                <div className="mt-2">
                  <ExerciseSummary log={log} />
                </div>
                {log.notes && <p className="mt-1.5 text-xs text-white/60">{log.notes}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
