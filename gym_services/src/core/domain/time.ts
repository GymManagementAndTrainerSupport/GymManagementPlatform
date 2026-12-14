export const DEFAULT_GYM_TIMEZONE = 'Africa/Addis_Ababa';

/** NFR-06: Returns YYYY-MM-DD in the gym's configured IANA timezone. */
export function toGymDateString(
  date: Date = new Date(),
  timeZone: string = DEFAULT_GYM_TIMEZONE,
): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isPastDateInGymTimezone(
  targetDate: Date,
  timeZone: string = DEFAULT_GYM_TIMEZONE,
  referenceDate: Date = new Date(),
): boolean {
  return toGymDateString(targetDate, timeZone) < toGymDateString(referenceDate, timeZone);
}
