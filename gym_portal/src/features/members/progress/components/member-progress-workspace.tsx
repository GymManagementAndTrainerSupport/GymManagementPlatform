'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { BodyMeasurementFormDialog } from '@/shared/ui/body-measurement-dialog';
import { CheckIcon } from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import type { ProgressTimeRange } from '@/shared/utils/progress-metrics';
import { recordMemberMeasurementAction } from '../actions';
import { computeMemberProgressData } from '../lib/progress-calculations';
import type {
  MemberBodyMeasurementRecord,
  MemberProgressPageData,
  RecordMeasurementInput,
} from '../types/member-progress.types';
import {
  MeasurementHistoryFullPage,
  MeasurementHistoryModal,
  MeasurementHistoryTrigger,
} from './measurement-history-section';
import {
  ProgressTrendsFullPage,
  ProgressTrendsModal,
  ProgressTrendsTrigger,
} from './progress-charts-section';
import { ProgressOverviewSection } from './progress-overview-section';
import { WorkoutProgressSection } from './workout-progress-section';

type ActiveSubView = 'none' | 'trends' | 'history';

export function MemberProgressWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberProgressPageData;
}) {
  const isDesktop = useMediaQuery('(min-width: 48rem)');
  const [range, setRange] = useState<ProgressTimeRange>(initialData.initialRange);
  const [measurements, setMeasurements] = useState<MemberBodyMeasurementRecord[]>(
    initialData.measurements
  );
  const [activeSubView, setActiveSubView] = useState<ActiveSubView>('none');
  const [recordDialogOpen, setRecordDialogOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const referenceDate = useMemo(
    () => new Date(initialData.generatedAt),
    [initialData.generatedAt]
  );

  const computed = useMemo(
    () =>
      computeMemberProgressData(
        {
          measurements,
          workoutLogs: initialData.workoutLogs,
          attendance: initialData.attendance,
          range,
          locale,
        },
        referenceDate
      ),
    [measurements, initialData.workoutLogs, initialData.attendance, range, locale, referenceDate]
  );

  const handleSaveMeasurement = (input: RecordMeasurementInput) => {
    setSaveError(null);
    setSaveSuccess(null);
    startTransition(async () => {
      try {
        const res = await recordMemberMeasurementAction({ locale, ...input });
        if (!res.ok) {
          setSaveError(res.message);
          return;
        }
        setMeasurements((prev) =>
          [res.record, ...prev].sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt))
        );
        setRecordDialogOpen(false);
        setSaveSuccess('Measurement recorded and progress charts updated.');
      } catch {
        setSaveError('Could not save your measurement right now. Please try again.');
      }
    });
  };

  const openRecordModal = () => {
    setSaveError(null);
    setRecordDialogOpen(true);
  };

  const openSubView = (view: Exclude<ActiveSubView, 'none'>) => {
    setActiveSubView(view);
    if (!isDesktop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const showMobileTrendsPage = activeSubView === 'trends' && !isDesktop;
  const showMobileHistoryPage = activeSubView === 'history' && !isDesktop;

  return (
    <div className="space-y-6 py-1 sm:py-2">
      {saveSuccess && (
        <div
          role="status"
          className="border-brand-400/40 bg-brand-400/15 text-brand-200 flex items-center gap-2 rounded border px-4 py-2.5 text-sm font-medium"
        >
          <CheckIcon className="text-brand-300 size-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {showMobileTrendsPage ? (
        <ProgressTrendsFullPage
          locale={locale}
          range={range}
          measurementsNewestFirst={computed.measurementsNewestFirst}
          availableMetrics={computed.availableMetrics}
          exerciseSeries={computed.exerciseSeries}
          onBack={() => setActiveSubView('none')}
        />
      ) : showMobileHistoryPage ? (
        <MeasurementHistoryFullPage
          locale={locale}
          range={range}
          measurementsInRange={computed.measurementsNewestFirst}
          allMeasurementsNewestFirst={measurements}
          onBack={() => setActiveSubView('none')}
          onOpenRecordModal={openRecordModal}
        />
      ) : (
        <>
          <ProgressOverviewSection
            locale={locale}
            range={range}
            onRangeChange={setRange}
            activePlanTitle={initialData.activePlanTitle}
            overview={computed.overview}
          />

          <ProgressTrendsTrigger
            range={range}
            measurementsNewestFirst={computed.measurementsNewestFirst}
            exerciseSeries={computed.exerciseSeries}
            onOpenTrends={() => openSubView('trends')}
          />

          <MeasurementHistoryTrigger
            locale={locale}
            range={range}
            measurementsInRange={computed.measurementsNewestFirst}
            allMeasurementsNewestFirst={measurements}
            onOpenHistory={() => openSubView('history')}
          />

          <WorkoutProgressSection
            locale={locale}
            workoutLogsNewestFirst={computed.workoutLogsNewestFirst}
            weeklyConsistency={computed.weeklyConsistency}
          />
        </>
      )}

      <ProgressTrendsModal
        open={activeSubView === 'trends' && isDesktop}
        locale={locale}
        range={range}
        measurementsNewestFirst={computed.measurementsNewestFirst}
        availableMetrics={computed.availableMetrics}
        exerciseSeries={computed.exerciseSeries}
        onClose={() => setActiveSubView('none')}
      />

      <MeasurementHistoryModal
        open={activeSubView === 'history' && isDesktop}
        locale={locale}
        range={range}
        measurementsInRange={computed.measurementsNewestFirst}
        allMeasurementsNewestFirst={measurements}
        onClose={() => setActiveSubView('none')}
        onOpenRecordModal={openRecordModal}
      />

      <BodyMeasurementFormDialog
        key={recordDialogOpen ? 'open' : 'closed'}
        open={recordDialogOpen}
        title="Record Body Measurement"
        subtitle="Self-recorded entry saved to demo storage until backend Module 10 connects."
        todayIso={initialData.generatedAt.slice(0, 10)}
        pending={pending}
        errorMessage={saveError}
        onClose={() => setRecordDialogOpen(false)}
        onSubmit={handleSaveMeasurement}
      />
    </div>
  );
}
