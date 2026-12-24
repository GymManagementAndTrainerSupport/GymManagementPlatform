import type { OpeningHours, TimeRange, Weekday } from '../types';

export const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SHORT_TO_WEEKDAY: Record<string, Weekday> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** Weekday and minutes since midnight at `now` in the branch's own time zone. */
export function localTime(now: Date, timeZone: string): { day: Weekday; minutes: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const day = SHORT_TO_WEEKDAY[get('weekday')];
    if (!day) return null;
    return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
  } catch {
    return null; // Unknown time zone: treat the hours as unusable rather than guess.
  }
}

const previousDay = (day: Weekday) => WEEKDAYS[(WEEKDAYS.indexOf(day) + 6) % 7];

/**
 * Whether the branch is open at `now`, using its configured hours and time zone.
 * Ranges that close after midnight (close earlier than open) count on the next morning too.
 * Returns null when the hours are missing or cannot be evaluated.
 */
export function isOpenAt(hours: OpeningHours | null, now: Date): boolean | null {
  if (!hours) return null;
  const local = localTime(now, hours.timeZone);
  if (!local) return null;

  const inRange = ({ open, close }: TimeRange, minutes: number, sameDay: boolean) => {
    const start = toMinutes(open);
    const end = toMinutes(close);
    if (start === end) return sameDay; // open around the clock
    if (end > start) return sameDay && minutes >= start && minutes < end;
    return sameDay ? minutes >= start : minutes < end; // past midnight
  };

  return (
    (hours.weekly[local.day] ?? []).some((range) => inRange(range, local.minutes, true)) ||
    (hours.weekly[previousDay(local.day)] ?? []).some(
      (range) =>
        toMinutes(range.close) < toMinutes(range.open) && inRange(range, local.minutes, false)
    )
  );
}
