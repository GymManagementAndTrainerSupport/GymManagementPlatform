'use client';

import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { ArrowRightIcon } from '@/shared/ui/icons';
import type {
  ManagerWebsiteConfig,
  WebsiteBranchSummary,
  WebsiteValidationErrors,
} from '../types/manager-website.types';

const LABEL_CLASS =
  'mb-1 block text-[10px] font-semibold tracking-[0.08em] text-white/65 uppercase';

export function WebsiteInfoSection({
  locale,
  config,
  activeBranches,
  errors,
  onChange,
}: {
  locale: Locale;
  config: ManagerWebsiteConfig;
  activeBranches: WebsiteBranchSummary[];
  errors: WebsiteValidationErrors;
  onChange: (patch: Partial<ManagerWebsiteConfig>) => void;
}) {
  return (
    <div className="space-y-3.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="website-gym-name" className={LABEL_CLASS}>
            Gym Name *
          </label>
          <input
            id="website-gym-name"
            type="text"
            maxLength={80}
            value={config.name}
            onChange={(event) => onChange({ name: event.target.value })}
            className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
          />
          {errors.name && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="website-tagline" className={LABEL_CLASS}>
            Tagline
          </label>
          <input
            id="website-tagline"
            type="text"
            maxLength={140}
            value={config.tagline}
            onChange={(event) => onChange({ tagline: event.target.value })}
            placeholder="Short hero headline"
            className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="website-description" className={LABEL_CLASS}>
            Description *
          </label>
          <textarea
            id="website-description"
            rows={2}
            maxLength={600}
            value={config.description}
            onChange={(event) => onChange({ description: event.target.value })}
            placeholder="Briefly introduce your gym."
            className={`${portalFieldSurface} w-full resize-none px-3 py-2 text-sm`}
          />
          {errors.description && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {errors.description}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="website-story" className={LABEL_CLASS}>
            About / Story
          </label>
          <textarea
            id="website-story"
            rows={2}
            maxLength={1500}
            value={config.story}
            onChange={(event) => onChange({ story: event.target.value })}
            placeholder="Optional background or mission."
            className={`${portalFieldSurface} w-full resize-none px-3 py-2 text-sm`}
          />
        </div>
      </div>

      <div className="grid gap-3 border-t border-white/10 pt-3.5 sm:grid-cols-3">
        <div>
          <label htmlFor="website-contact-phone" className={LABEL_CLASS}>
            Phone
          </label>
          <input
            id="website-contact-phone"
            type="tel"
            value={config.contactPhone}
            onChange={(event) => onChange({ contactPhone: event.target.value })}
            placeholder="0116624410"
            className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
          />
        </div>

        <div>
          <label htmlFor="website-contact-email" className={LABEL_CLASS}>
            Email
          </label>
          <input
            id="website-contact-email"
            type="email"
            value={config.contactEmail}
            onChange={(event) => onChange({ contactEmail: event.target.value })}
            placeholder="info@yourgym.example"
            className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
          />
          {errors.contactEmail && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {errors.contactEmail}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="website-contact-address" className={LABEL_CLASS}>
            Address
          </label>
          <input
            id="website-contact-address"
            type="text"
            value={config.contactAddress}
            onChange={(event) => onChange({ contactAddress: event.target.value })}
            placeholder="Street, city"
            className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-white/55">
        <span>
          {activeBranches.length}{' '}
          {activeBranches.length === 1 ? 'active branch' : 'active branches'} &amp; hours sync from
          Branches &amp; Facilities.
        </span>
        <Link
          href={`/${locale}/manager/branches`}
          className="text-brand-300 hover:text-brand-200 inline-flex items-center gap-1 font-semibold"
        >
          Manage Branches
          <ArrowRightIcon className="size-3" />
        </Link>
      </div>
    </div>
  );
}
