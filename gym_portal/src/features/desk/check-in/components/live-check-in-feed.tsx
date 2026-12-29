import type { Locale } from '@/shared/i18n/config';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import type { DeskCheckInFeedItem, DeskCheckInMethod } from '../types/desk-check-in.types';

const METHOD_LABELS: Record<DeskCheckInMethod, string> = {
  SELF_SERVICE_QR: 'Self-Service QR',
  MEMBER_CODE: 'Member Code',
  MEMBER_QR_SCAN: 'Member QR Scan',
};

function formatCheckInTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(iso));
}

/**
 * Compact live arrival feed showing only latest check-ins without turning into a full report table.
 */
export function LiveCheckInFeed({
  locale,
  feed,
  highlighted = false,
}: {
  locale: Locale;
  feed: DeskCheckInFeedItem[];
  highlighted?: boolean;
}) {
  const latest = feed.slice(0, 8);

  return (
    <section
      id="live-check-in-feed"
      aria-labelledby="live-feed-heading"
      className={`${portalGlassPanel} p-4 sm:p-5 ${highlighted ? 'border-brand-400/45' : ''}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="bg-brand-400 size-2 shrink-0 rounded-full motion-safe:animate-pulse"
          />
          <h3 id="live-feed-heading" className="text-sm font-semibold text-white sm:text-base">
            Live Check-in Feed
          </h3>
        </div>
        <span className="text-xs text-white/55 tabular-nums">Latest {latest.length}</span>
      </div>

      {latest.length === 0 ? (
        <p className="border-t border-white/10 pt-4 text-xs text-white/60">
          No check-ins recorded yet today.
        </p>
      ) : (
        <ul className="divide-y divide-white/10 border-t border-white/10">
          {latest.map((item) => (
            <li
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm ${
                item.isNewlyRecorded
                  ? 'border-l-brand-400 bg-brand-400/10 -mx-2 border-l-2 px-2'
                  : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate font-medium text-white">{item.memberName}</span>
                <span className="text-brand-400 shrink-0 font-mono text-xs font-medium">
                  {item.memberCode}
                </span>
                {item.isNewlyRecorded && (
                  <span className="bg-brand-400/20 text-brand-300 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
                    New
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-3 text-xs text-white/65">
                <span>{METHOD_LABELS[item.method]}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>{item.branchName}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <time dateTime={item.checkedInAt} className="text-white/85 tabular-nums">
                  {formatCheckInTime(item.checkedInAt, locale)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
