const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatMemberShortDate(dateValue: string): string {
  const parsed = new Date(dateValue.length === 10 ? `${dateValue}T12:00:00Z` : dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return SHORT_DATE_FORMATTER.format(parsed);
}
