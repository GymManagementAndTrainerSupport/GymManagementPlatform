/** Monday-first ordering helper uses JS Date.getDay() values (0 = Sun .. 6 = Sat). */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_ORDER: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

export const DAY_NAMES: Record<DayOfWeek, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

export const DAY_SHORT_NAMES: Record<DayOfWeek, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function dayOfWeekFromIsoDate(isoDate: string): DayOfWeek | null {
  if (!ISO_DATE_RE.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.getUTCDay() as DayOfWeek;
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/** Returns ISO YYYY-MM-DD dates for Monday..Sunday containing `isoDate`. */
export function weekDatesFor(isoDate: string): string[] {
  const dow = dayOfWeekFromIsoDate(isoDate) ?? 1;
  const offsetFromMonday = dow === 0 ? -6 : 1 - dow;
  const monday = addDaysIso(isoDate, offsetFromMonday);
  return Array.from({ length: 7 }, (_, i) => addDaysIso(monday, i));
}
