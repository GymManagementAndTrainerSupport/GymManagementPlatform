import type { OpeningHours, TimeRange, Weekday } from '@/features/gym-directory';
import { WEEKDAYS, localTime } from '@/features/gym-directory/lib/opening-hours';
import type {
  DeskBranchStatus,
  DeskGymStatus,
  FormattedWeeklyScheduleRow,
} from '../types/desk-gym-info.types';

export const WEEKDAY_FULL_LABELS: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export const DESK_GYM_STATUS_META: Record<
  DeskGymStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  ACTIVE: {
    label: 'Active',
    dotClass: 'bg-brand-400',
    textClass: 'text-white/90',
  },
  INACTIVE: {
    label: 'Inactive',
    dotClass: 'bg-white/40',
    textClass: 'text-white/60',
  },
  SUSPENDED: {
    label: 'Suspended',
    dotClass: 'bg-red-500',
    textClass: 'text-red-200',
  },
};

export const DESK_BRANCH_STATUS_META: Record<
  DeskBranchStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  ACTIVE: {
    label: 'Active',
    dotClass: 'bg-brand-400',
    textClass: 'text-white/90',
  },
  TEMPORARILY_CLOSED: {
    label: 'Temporarily Closed',
    dotClass: 'bg-red-500',
    textClass: 'text-red-200',
  },
  INACTIVE: {
    label: 'Inactive',
    dotClass: 'bg-white/40',
    textClass: 'text-white/60',
  },
};

export function formatTimeRangesLabel(ranges: TimeRange[]): string {
  if (ranges.length === 0) return 'Closed';
  return ranges
    .map((range) => {
      if (range.open === '00:00' && range.close === '00:00') return '24 Hours';
      return `${range.open} – ${range.close}`;
    })
    .join(', ');
}

export function buildWeeklyScheduleRows(openingHours: OpeningHours): FormattedWeeklyScheduleRow[] {
  return WEEKDAYS.map((day) => {
    const ranges = openingHours.weekly[day] ?? [];
    const isClosed = ranges.length === 0;
    return {
      day,
      dayLabel: WEEKDAY_FULL_LABELS[day],
      isClosed,
      ranges,
      hoursLabel: formatTimeRangesLabel(ranges),
    };
  });
}

export function getTodayWeekdayForBranch(
  openingHours: OpeningHours,
  referenceDate: Date = new Date()
): Weekday | null {
  return localTime(referenceDate, openingHours.timeZone)?.day ?? null;
}

export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
