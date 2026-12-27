'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { ChevronLeftIcon } from '@/shared/ui/icons';
import { weekDatesFor } from '@/shared/utils/calendar-week';
import { completeWorkoutSessionAction } from '../actions';
import type {
  LoggedExerciseEntry,
  MemberScheduledWorkoutSession,
  MemberTrainingPageData,
  MemberWorkoutLogRecord,
} from '../types/member-training.types';
import { ActiveWorkoutPlanCard } from './active-workout-plan-card';
import { WorkoutCompletionDialog } from './workout-completion-dialog';
import { WorkoutDetailsSection } from './workout-details-section';
import { WorkoutScheduleSection } from './workout-schedule-section';

function pickInitialSession(
  sessions: MemberScheduledWorkoutSession[],
  todayDate: string
): MemberScheduledWorkoutSession | null {
  if (sessions.length === 0) return null;
  const todays = sessions.find((s) => s.scheduledDate === todayDate);
  if (todays) return todays;
  const nextUpcoming = sessions.find((s) => s.scheduledDate > todayDate);
  if (nextUpcoming) return nextUpcoming;
  return sessions[sessions.length - 1] ?? null;
}

export function MemberTrainingWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberTrainingPageData;
}) {
  const initialSession = pickInitialSession(initialData.sessions, initialData.todayDate);

  const [sessions, setSessions] = useState<MemberScheduledWorkoutSession[]>(initialData.sessions);
  const [logs, setLogs] = useState<MemberWorkoutLogRecord[]>(initialData.workoutLogs);
  const [weekAnchorDate, setWeekAnchorDate] = useState<string>(initialData.todayDate);
  const [selectedDate, setSelectedDate] = useState<string>(
    initialSession?.scheduledDate ?? initialData.todayDate
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    initialSession?.id ?? null
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [pendingEntries, setPendingEntries] = useState<LoggedExerciseEntry[] | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;
  const existingLog =
    selectedSession !== null
      ? (logs.find((l) => l.scheduledSessionId === selectedSession.id) ?? null)
      : null;

  const handleSelectDate = (isoDate: string) => {
    setSelectedDate(isoDate);
    const matching = sessions.find((s) => s.scheduledDate === isoDate);
    setSelectedSessionId(matching?.id ?? null);
  };

  const handleChangeWeek = (nextAnchorDate: string) => {
    setWeekAnchorDate(nextAnchorDate);
    const nextWeekDates = weekDatesFor(nextAnchorDate);
    const nextWeekSet = new Set(nextWeekDates);
    const sessionInNextWeek =
      sessions.find(
        (s) => s.scheduledDate === initialData.todayDate && nextWeekSet.has(s.scheduledDate)
      ) ?? sessions.find((s) => nextWeekSet.has(s.scheduledDate));

    if (sessionInNextWeek) {
      setSelectedDate(sessionInNextWeek.scheduledDate);
      setSelectedSessionId(sessionInNextWeek.id);
    } else {
      setSelectedDate(nextWeekDates[0]);
      setSelectedSessionId(null);
    }
  };

  const handleConfirmCompletion = (note: string) => {
    if (!selectedSession || !pendingEntries) return;
    setSubmitError(null);
    startTransition(async () => {
      try {
        const res = await completeWorkoutSessionAction({
          locale,
          scheduledSessionId: selectedSession.id,
          exercises: pendingEntries,
          note,
        });
        if (!res.ok) {
          setSubmitError(res.message);
          return;
        }
        setLogs((prev) => [...prev, res.log]);
        setSessions((prev) =>
          prev.map((sess) => (sess.id === res.updatedSession.id ? res.updatedSession : sess))
        );
        setPendingEntries(null);
      } catch {
        setSubmitError('Unable to save your workout log right now. Please try again.');
      }
    });
  };

  return (
    <div className="space-y-6 py-1 sm:py-2">
      <div className={mobileDetailOpen ? 'hidden space-y-6 lg:block' : 'space-y-6'}>
        <ActiveWorkoutPlanCard locale={locale} plan={initialData.activePlan} />

        {initialData.activePlan && (
          <WorkoutScheduleSection
            locale={locale}
            todayDate={initialData.todayDate}
            weekAnchorDate={weekAnchorDate}
            onChangeWeekAnchor={handleChangeWeek}
            sessions={sessions}
            selectedDate={selectedDate}
            selectedSessionId={selectedSessionId}
            onSelectDate={handleSelectDate}
            onOpenMobileSession={(sessionId) => {
              setSelectedSessionId(sessionId);
              setMobileDetailOpen(true);
            }}
          />
        )}
      </div>

      {initialData.activePlan && (
        <div className={mobileDetailOpen ? 'block' : 'hidden lg:block'}>
          {mobileDetailOpen && (
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-white/75 hover:text-white lg:hidden"
            >
              <ChevronLeftIcon className="size-4" />
              <span>Back to Schedule</span>
            </button>
          )}

          <WorkoutDetailsSection
            key={selectedSession?.id ?? 'none'}
            locale={locale}
            session={selectedSession}
            existingLog={existingLog}
            onOpenCompletionModal={(entries) => {
              setSubmitError(null);
              setPendingEntries(entries);
            }}
          />
        </div>
      )}

      <WorkoutCompletionDialog
        open={pendingEntries !== null}
        session={selectedSession}
        entries={pendingEntries ?? []}
        pending={pending}
        submitError={submitError}
        onCancel={() => setPendingEntries(null)}
        onConfirm={handleConfirmCompletion}
      />
    </div>
  );
}
