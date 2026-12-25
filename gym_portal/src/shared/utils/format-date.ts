import type { Locale } from '@/shared/i18n/config';

const INTL_LOCALES: Record<Locale, string> = {
  en: 'en-US',
  am: 'am-ET',
};

function formatUtcDate(
  value: string,
  locale: Locale,
  month: 'short' | 'long'
): string {
  const iso = value.length === 10 ? `${value}T12:00:00Z` : value;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    month,
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

/**
 * Formats an ISO date (`YYYY-MM-DD`) or ISO date-time string as a concise readable date
 * without local-timezone day drift.
 */
export function formatShortDate(value: string, locale: Locale = 'en'): string {
  return formatUtcDate(value, locale, 'short');
}

/**
 * Formats an ISO date cleanly with a full month name (e.g. "January 15, 2027").
 */
export function formatLongDate(value: string, locale: Locale = 'en'): string {
  return formatUtcDate(value, locale, 'long');
}
