'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalPrimaryButton } from '@/shared/layout/portal/portal-styles';
import { BodyMeasurementFormDialog } from '@/shared/ui/body-measurement-dialog';
import { AlertCircleIcon, CheckIcon, PlusIcon, RefreshCwIcon, UserIcon } from '@/shared/ui/icons';
import type { BodyMeasurementInput } from '@/shared/utils/measurement-validation';
import { pageTitle, quietButton } from '../../members/components/styles';
import {
  correctTrainerMeasurementAction,
  loadMemberProgressAction,
  recordTrainerMeasurementAction,
} from '../actions';
import { PROGRESS_RANGE_LABELS } from '../lib/progress-metrics';
import type {
  BodyMeasurementRecord,
  MemberProgressDetail,
  MemberProgressInitialData,
  ProgressTimeRange,
} from '../types/member-progress.types';
import { MeasurementHistory } from './measurement-history';
import { MemberProgressList } from './member-progress-list';
import { ProgressInsightsSection } from './progress-insights-section';
import { ProgressOverview } from './progress-overview';
import { WorkoutProgress } from './workout-progress';

const RANGES: ProgressTimeRange[] = ['30d', '90d', 'all'];

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : 'Never');

/**
 * Member Progress: displays the searchable/filterable assigned-members row-card list when no
 * member is selected, and switches to the member's progress detail view (with a back button)
 * once a member is chosen.
 */
export function MemberProgressExplorer({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberProgressInitialData;
}) {
  const { members } = initialData;
  const [selectedMemberId, setSelectedMemberId] = useState(initialData.initialMemberId ?? '');
  const [range, setRange] = useState<ProgressTimeRange>(initialData.initialRange);
  const [detail, setDetail] = useState<MemberProgressDetail | null>(initialData.initialDetail);
  const [error, setError] = useState<string | null>(initialData.initialError);
  const [loading, startTransition] = useTransition();
  const [dialogMode, setDialogMode] = useState<
    { kind: 'closed' } | { kind: 'add' } | { kind: 'edit'; record: BodyMeasurementRecord }
  >({ kind: 'closed' });
  const [measurementError, setMeasurementError] = useState<string | null>(null);
  const [measurementNotice, setMeasurementNotice] = useState<string | null>(null);
  const [savingMeasurement, startSavingMeasurement] = useTransition();

  const progressBase = `/${locale}/trainer/progress`;

  const syncUrl = (memberId: string, nextRange: ProgressTimeRange) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (memberId) {
      params.set('memberId', memberId);
      if (nextRange !== '30d') params.set('range', nextRange);
    }
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `${progressBase}?${qs}` : progressBase);
  };

  const fetchProgress = (memberId: string, nextRange: ProgressTimeRange) => {
    setError(null);
    if (!memberId) {
      setDetail(null);
      return;
    }
    startTransition(async () => {
      const result = await loadMemberProgressAction({ locale, memberId, range: nextRange });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setDetail(result.detail);
    });
  };

  const handleSelectMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    syncUrl(memberId, range);
    fetchProgress(memberId, range);
  };

  const handleBackToMembers = (event?: React.MouseEvent) => {
    if (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
    }
    setSelectedMemberId('');
    setDetail(null);
    setError(null);
    setMeasurementNotice(null);
    syncUrl('', range);
  };

  const handleSaveMeasurement = (input: BodyMeasurementInput) => {
    if (!selectedMemberId || dialogMode.kind === 'closed') return;
    setMeasurementError(null);
    setMeasurementNotice(null);

    startSavingMeasurement(async () => {
      const result =
        dialogMode.kind === 'edit'
          ? await correctTrainerMeasurementAction({
              locale,
              memberId: selectedMemberId,
              recordId: dialogMode.record.id,
              range,
              input,
            })
          : await recordTrainerMeasurementAction({
              locale,
              memberId: selectedMemberId,
              range,
              input,
            });

      if (!result.ok) {
        setMeasurementError(result.message);
        return;
      }

      setDetail(result.detail);
      setMeasurementNotice(
        dialogMode.kind === 'edit'
          ? 'Measurement corrected (previous entry kept in history).'
          : `New measurement recorded for ${result.detail.member.fullName}.`
      );
      setDialogMode({ kind: 'closed' });
    });
  };

  const handleChangeRange = (nextRange: ProgressTimeRange) => {
    setRange(nextRange);
    syncUrl(selectedMemberId, nextRange);
    if (selectedMemberId) {
      fetchProgress(selectedMemberId, nextRange);
    }
  };

  const activeMember =
    detail?.member ?? members.find((m) => m.id === selectedMemberId) ?? null;

  const hasAnyProgress =
    !!detail && (detail.measurements.length > 0 || detail.workoutLogs.length > 0);

  if (!selectedMemberId) {
    return (
      <div className="py-1 text-white sm:py-2">
        <div className="mb-5">
          <h2 className={pageTitle}>Member Progress</h2>
          <p className="mt-1 text-sm text-white/80">
            Monitor member performance, measurements, and fitness progress.
          </p>
        </div>

        <MemberProgressList
          locale={locale}
          members={members}
          onSelectMember={handleSelectMember}
        />
      </div>
    );
  }

  return (
    <div className="py-1 text-white sm:py-2">
      <Link
        href={progressBase}
        onClick={handleBackToMembers}
        className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-white/70 hover:text-white"
      >
        ← Member Progress
      </Link>

      <div className="mb-5 flex flex-col gap-4 border border-white/15 bg-black/60 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="border-brand-400/40 bg-brand-400/15 text-brand-300 grid size-11 shrink-0 place-items-center border text-sm font-bold">
              {activeMember?.initials || <UserIcon className="size-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-heading truncate text-2xl leading-tight font-semibold tracking-[0.02em] uppercase sm:text-3xl">
                {activeMember?.fullName ?? 'Member Progress'}
              </h2>
              {activeMember && (
                <p className="mt-0.5 text-xs text-white/60">
                  {activeMember.memberCode} · {activeMember.branchName}
                </p>
              )}
            </div>
          </div>

          {activeMember && (
            <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                  Fitness goal
                </dt>
                <dd className="mt-0.5 text-white">
                  {activeMember.fitnessGoal ?? (
                    <span className="text-white/45">Not set yet</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                  Active workout plan
                </dt>
                <dd className="mt-0.5 text-white">
                  {activeMember.activePlanTitle ?? (
                    <span className="text-white/45">No active plan</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                  Last check-in
                </dt>
                <dd className="mt-0.5 text-white">{formatDate(activeMember.lastCheckInAt)}</dd>
              </div>
            </dl>
          )}
        </div>

        <div
          role="group"
          aria-label="Time period"
          className="inline-flex shrink-0 self-start border border-white/20 bg-black/50"
        >
          {RANGES.map((option) => (
            <button
              key={option}
              type="button"
              disabled={loading}
              aria-pressed={range === option}
              onClick={() => handleChangeRange(option)}
              className={`h-9 px-3 text-xs font-semibold whitespace-nowrap motion-safe:transition-colors ${
                range === option
                  ? 'bg-brand-400 text-black'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {PROGRESS_RANGE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div aria-busy="true" aria-label="Loading member progress" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <div key={card} className="h-24 animate-pulse border border-white/10 bg-white/5" />
            ))}
          </div>
          <div className="h-52 animate-pulse border border-white/10 bg-white/5" />
          <div className="h-52 animate-pulse border border-white/10 bg-white/5" />
        </div>
      )}

      {!loading && error && (
        <section
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-4 border border-rose-300/40 bg-zinc-900/80 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="mt-0.5 size-5 shrink-0 text-rose-200" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load member progress</p>
              <p className="mt-0.5 text-xs text-white/75">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchProgress(selectedMemberId, range)}
            className={quietButton}
          >
            <RefreshCwIcon className="size-3.5" />
            Retry
          </button>
        </section>
      )}

      {!loading && !error && detail && !hasAnyProgress && (
        <section className="mb-6 border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <h3 className="text-base font-semibold text-white">
            No progress records for {detail.member.fullName}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-white/70">
            No body measurements or workout logs were recorded during{' '}
            {PROGRESS_RANGE_LABELS[range].toLowerCase()}.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMeasurementError(null);
                setDialogMode({ kind: 'add' });
              }}
              className={`${portalPrimaryButton} h-9 rounded px-3 text-xs`}
            >
              <PlusIcon className="size-3.5" />
              Record Measurement
            </button>
            {range !== 'all' && (
              <button
                type="button"
                onClick={() => handleChangeRange('all')}
                className={quietButton}
              >
                Show all recorded history
              </button>
            )}
          </div>
        </section>
      )}

      {!loading && !error && measurementNotice && (
        <div
          role="status"
          className="border-brand-400/40 bg-brand-400/15 text-brand-200 mb-4 flex items-center gap-2 rounded border px-4 py-2.5 text-sm font-medium"
        >
          <CheckIcon className="text-brand-300 size-4 shrink-0" />
          <span>{measurementNotice}</span>
        </div>
      )}

      {!loading && !error && detail && hasAnyProgress && (
        <>
          <ProgressOverview overview={detail.overview} periodLabel={PROGRESS_RANGE_LABELS[range]} />
          <MeasurementHistory
            measurements={detail.measurements}
            onAddMeasurement={() => {
              setMeasurementError(null);
              setDialogMode({ kind: 'add' });
            }}
            onCorrectMeasurement={(record) => {
              setMeasurementError(null);
              setDialogMode({ kind: 'edit', record });
            }}
          />
          <WorkoutProgress workoutLogs={detail.workoutLogs} />
        </>
      )}

      {!loading && !error && detail && (
        <ProgressInsightsSection
          key={`${detail.member.id}:${range}`}
          locale={locale}
          memberId={detail.member.id}
          memberName={detail.member.fullName}
          range={range}
        />
      )}

      <BodyMeasurementFormDialog
        key={
          dialogMode.kind === 'edit'
            ? `edit-${dialogMode.record.id}`
            : dialogMode.kind === 'add'
              ? `add-${selectedMemberId}`
              : 'closed'
        }
        open={dialogMode.kind !== 'closed'}
        title={
          dialogMode.kind === 'edit'
            ? `Correct Measurement · ${activeMember?.fullName ?? 'Member'}`
            : `Record Measurement · ${activeMember?.fullName ?? 'Member'}`
        }
        subtitle={
          dialogMode.kind === 'edit'
            ? 'SRS FR-PRG-07: saves a corrected entry while keeping the prior record marked as superseded.'
            : 'Saved to trainer demo storage for this assigned member until Module 10 endpoints connect.'
        }
        submitLabel={dialogMode.kind === 'edit' ? 'Save Correction' : 'Save Measurement'}
        todayIso={new Date().toISOString().slice(0, 10)}
        initialValues={
          dialogMode.kind === 'edit'
            ? {
                recordedDate: dialogMode.record.recordedAt.slice(0, 10),
                weightKg: dialogMode.record.weightKg,
                heightCm: dialogMode.record.heightCm ?? null,
                bodyFatPercent: dialogMode.record.bodyFatPercent,
                chestCm: dialogMode.record.chestCm,
                waistCm: dialogMode.record.waistCm,
                hipsCm: dialogMode.record.hipsCm ?? null,
                armCm: dialogMode.record.armCm ?? null,
                thighCm: dialogMode.record.thighCm ?? null,
                notes: dialogMode.record.notes,
              }
            : null
        }
        pending={savingMeasurement}
        errorMessage={measurementError}
        onClose={() => setDialogMode({ kind: 'closed' })}
        onSubmit={handleSaveMeasurement}
      />
    </div>
  );
}
