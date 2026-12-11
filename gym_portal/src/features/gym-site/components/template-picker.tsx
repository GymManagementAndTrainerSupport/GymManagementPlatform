'use client';

import { useState, useTransition } from 'react';
import { chooseTemplate } from '../actions/template';
import type { GymSiteDictionary } from '../lib/site-context';
import { SITE_TEMPLATES, type SiteTemplateId } from '../types';

/**
 * Template selection, ready to move into the Manager Portal. Each card shows the gym's own website
 * rendered in that template (a scaled-down live page), with Preview and Select actions.
 */
export function TemplatePicker({
  subdomain,
  current,
  t,
}: {
  subdomain: string;
  current: SiteTemplateId;
  t: GymSiteDictionary['templates'];
}) {
  const [selected, setSelected] = useState(current);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const select = (template: SiteTemplateId) =>
    startTransition(async () => {
      const { ok } = await chooseTemplate(subdomain, template);
      if (ok) setSelected(template);
      setMessage(ok ? t.saved : t.failed);
    });

  return (
    <div>
      <p role="status" aria-live="polite" className="min-h-6 text-sm text-zinc-600">
        {pending ? t.saving : message}
      </p>
      <ul className="mt-4 grid gap-6 lg:grid-cols-3">
        {SITE_TEMPLATES.map((id) => {
          const isCurrent = id === selected;
          return (
            <li
              key={id}
              className={`flex flex-col overflow-hidden rounded-xl border-2 bg-white ${isCurrent ? 'border-zinc-900 shadow-lg' : 'border-zinc-200'}`}
            >
              {/* Decorative live preview; the Preview link below is the accessible way in. */}
              <div
                aria-hidden="true"
                className="relative aspect-[16/10] overflow-hidden border-b border-zinc-200 bg-zinc-100"
              >
                <iframe
                  src={`/?template=${id}`}
                  title={t.previewLabel.replace('{name}', t[id].name)}
                  tabIndex={-1}
                  loading="lazy"
                  className="pointer-events-none absolute top-0 left-0 h-[400%] w-[400%] origin-top-left scale-25 border-0"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-zinc-900">{t[id].name}</h3>
                  {isCurrent && (
                    <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white">
                      {t.current}
                    </span>
                  )}
                </div>
                <p className="mt-2 flex-1 text-sm text-zinc-600">{t[id].description}</p>
                <div className="mt-5 flex gap-3">
                  <a
                    href={`/?template=${id}`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md border border-zinc-300 px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  >
                    {t.preview}
                    <span className="sr-only">: {t[id].name}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => select(id)}
                    disabled={isCurrent || pending}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t.select}
                    <span className="sr-only">: {t[id].name}</span>
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
