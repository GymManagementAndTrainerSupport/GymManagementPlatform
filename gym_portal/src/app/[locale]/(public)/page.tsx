import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isLocale, defaultLocale } from '@/shared/i18n/config';

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getDictionary(isLocale(locale) ? locale : defaultLocale);

  return (
    <section className="mx-auto flex max-w-3xl flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">{t.app.name}</h1>
      <p className="text-zinc-600 dark:text-zinc-400">{t.app.tagline}</p>
    </section>
  );
}
