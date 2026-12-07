import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getSiteContext } from '../lib/site-context';
import type { SiteParams } from './site-page';
import { TemplatePicker } from './template-picker';

/**
 * Development-only page at /templates on a gym's site for trying the template picker with sample
 * data. Not linked from the site and not indexed; returns 404 when sample data is off, because
 * choosing a template belongs to the Manager Portal.
 */
export function TemplatePickerPage({ params }: { params: SiteParams }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: SiteParams }) {
  await connection();
  if (!isMockDataEnabled()) notFound();
  const { site: subdomain, view } = await params;
  const ctx = await getSiteContext(subdomain, view);
  if (!ctx) notFound();
  const { site, t } = ctx;
  return (
    <main className="min-h-dvh bg-zinc-50 px-5 py-12 font-sans text-zinc-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold text-zinc-500">{site.gym.name}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{t.templates.title}</h1>
        <p className="mt-3 max-w-2xl text-zinc-600">{t.templates.intro}</p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
        >
          {t.templates.open}
        </Link>
        <div className="mt-6">
          <TemplatePicker
            subdomain={site.gym.subdomain}
            current={site.website.template}
            t={t.templates}
          />
        </div>
      </div>
    </main>
  );
}
