/** Fills `{name}` placeholders in a dictionary string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/** Picks the singular or plural dictionary string. */
export const plural = (count: number, one: string, many: string) =>
  fill(count === 1 ? one : many, { count });

/** Distance for display: one decimal under 10 km, whole kilometres above, never "0". */
export function formatDistance(km: number, locale: string): string {
  const format = (value: number, digits: number) =>
    new Intl.NumberFormat(locale === 'am' ? 'am-ET' : 'en', {
      maximumFractionDigits: digits,
    }).format(value);
  return km < 0.1 ? `< ${format(0.1, 1)}` : format(km, km < 10 ? 1 : 0);
}
