import { platformOrigin } from '@/features/gym-site/lib/host';
import { siteConfig } from '@/shared/config/site';
import { getDictionary } from '@/shared/i18n/get-dictionary';

// Unknown subdomain, or a gym whose website is not public (inactive, suspended, unpublished).
// Deliberately neutral: it belongs to no gym.
export default async function GymSiteNotFound() {
  const { notFound: t } = (await getDictionary('en')).gymSite;
  return (
    <main className="grid min-h-dvh place-items-center bg-zinc-50 px-6 font-sans text-zinc-900">
      <title>{t.title}</title>
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-zinc-500 uppercase">404</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{t.title}</h1>
        <p className="mt-3 text-zinc-600">{t.description}</p>
        <a
          href={`${platformOrigin}/en/gyms`}
          className="mt-8 inline-flex min-h-12 items-center rounded-md bg-zinc-900 px-6 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          {t.explore.replace('{platform}', siteConfig.name)}
        </a>
      </div>
    </main>
  );
}
