import type { Locale } from '@/shared/i18n/config';

const intlLocales: Record<Locale, string> = { en: 'en', am: 'am-ET' };

// "ETB 1,000" style price. Whole amounts drop the decimals.
export function formatPrice(amount: number, currency: string, locale: Locale): string {
  try {
    return new Intl.NumberFormat(intlLocales[locale], {
      style: 'currency',
      currency,
      currencyDisplay: 'code',
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Unknown currency code: still show something sensible.
    return `${currency} ${amount.toLocaleString(intlLocales[locale])}`;
  }
}

export function formatCount(value: number, locale: Locale): string {
  return value.toLocaleString(intlLocales[locale]);
}
