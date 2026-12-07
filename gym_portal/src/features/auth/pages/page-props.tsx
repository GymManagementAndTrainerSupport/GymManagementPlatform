import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';

export type AuthPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const localeOf = (raw: string): Locale => (isLocale(raw) ? raw : defaultLocale);

/** One query value (the first when repeated). */
export const param = (
  query: Record<string, string | string[] | undefined>,
  name: string
): string | null => {
  const value = query[name];
  return (Array.isArray(value) ? value[0] : value) ?? null;
};

/** Shown while a page that depends on the URL loads. */
export function FormSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 motion-safe:animate-pulse">
      <div className="h-12 w-2/3 bg-white/10" />
      <div className="h-4 w-full bg-white/5" />
      <div className="mt-4 h-12 w-full bg-white/5" />
      <div className="h-12 w-full bg-white/5" />
      <div className="h-[52px] w-full bg-white/10" />
    </div>
  );
}
