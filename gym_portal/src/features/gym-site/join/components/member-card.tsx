import Image from 'next/image';
import type { Locale } from '@/shared/i18n/config';
import type { JoinConfirmation } from '../types';
import type { JoinShared } from './join-gym';

const intlLocales: Record<Locale, string> = { en: 'en-GB', am: 'am-ET' };

/** "7 Dec 2026" for an ISO date (YYYY-MM-DD) or date-time. */
export function formatDate(value: string, locale: Locale): string {
  const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  return new Intl.DateTimeFormat(intlLocales[locale], {
    dateStyle: 'medium',
    timeZone: value.length === 10 ? 'UTC' : undefined,
  }).format(date);
}

/**
 * The new member's card: name, the member code the backend generated, and the active
 * membership. Not a credential: it carries no QR code, because the platform has no member QR
 * credential yet (attendance uses the branch's rotating kiosk code).
 */
export function MemberCard({
  shared: { t, theme, gym },
  confirmation: { member, membership },
}: {
  shared: JoinShared;
  confirmation: JoinConfirmation;
}) {
  const rows: [string, string][] = [
    [t.success.plan, membership.planName],
    [
      t.success.coverage,
      membership.coverage === 'all_branches'
        ? t.success.allBranches
        : (membership.branch?.name ?? '—'),
    ],
    [t.success.validFrom, formatDate(membership.startDate, gym.locale)],
    [t.success.validUntil, formatDate(membership.endDate, gym.locale)],
  ];
  return (
    <article
      aria-label={t.success.card}
      className={`${theme.card} w-full max-w-md break-inside-avoid overflow-hidden print:border print:border-black print:bg-white print:shadow-none`}
    >
      <div className="bg-gym-primary text-gym-on-primary flex items-center gap-3 px-5 py-4 print:[print-color-adjust:exact]">
        {gym.logo && (
          <span className="grid size-10 shrink-0 place-items-center bg-white p-1">
            <Image
              src={gym.logo.url}
              alt=""
              width={40}
              height={40}
              unoptimized={gym.logo.url.endsWith('.svg')}
              className="size-full object-contain"
            />
          </span>
        )}
        <p className="font-site-display min-w-0 flex-1 truncate text-lg font-bold">{gym.name}</p>
        <p className="text-xs font-semibold tracking-[0.16em] uppercase">{t.success.card}</p>
      </div>
      <div className="grid gap-5 p-5 print:**:text-black">
        <p className="text-xl font-semibold break-words">{member.fullName}</p>
        <div>
          <p className={`text-xs font-semibold tracking-[0.14em] uppercase ${theme.muted}`}>
            {t.success.memberCode}
          </p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-[0.12em]">{member.memberCode}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm">
          <div>
            <dt className={theme.muted}>{t.success.status}</dt>
            <dd className="flex items-center gap-2 font-semibold">
              <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
              {t.success.active}
            </dd>
          </div>
          {rows.map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className={theme.muted}>{term}</dt>
              <dd className="font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
