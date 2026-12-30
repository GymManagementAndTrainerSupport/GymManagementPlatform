'use client';

import type { Locale } from '@/shared/i18n/config';
import { portalTableClasses } from '@/shared/layout/portal/portal-table-parts';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { formatShortDate } from '@/shared/utils/format-date';
import { DESK_INQUIRY_TYPE_LABELS, getNextFollowUpSummary } from '../lib/desk-inquiries-rules';
import type { DeskInquiryRecord } from '../types/desk-inquiries.types';
import { InquiryStatusFlag } from './inquiry-status-flag';

function NextFollowUpCell({
  inquiry,
  todayDate,
  currentTimeHHmm,
  locale,
}: {
  inquiry: DeskInquiryRecord;
  todayDate: string;
  currentTimeHHmm: string;
  locale: Locale;
}) {
  const next = getNextFollowUpSummary(inquiry, todayDate, currentTimeHHmm);
  if (!next) {
    return <span className="text-sm text-white/40">—</span>;
  }

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-sm whitespace-nowrap">
        <span
          aria-hidden="true"
          className={`size-1.5 shrink-0 rounded-full ${
            next.isOverdue ? 'bg-red-500' : 'bg-amber-400'
          }`}
        />
        <span className={next.isOverdue ? 'font-medium text-red-200' : 'text-white/85'}>
          {next.isOverdue ? 'Overdue · ' : ''}
          {formatShortDate(next.followUp.dueDate, locale)}
        </span>
      </div>
      <p className="mt-0.5 pl-3.5 font-mono text-xs text-white/55 tabular-nums">
        {next.followUp.dueTime}
        {next.pendingCount > 1 ? ` · +${next.pendingCount - 1} more` : ''}
      </p>
    </div>
  );
}

/**
 * Desktop: scannable Inquiries & Follow-ups table.
 * Mobile: compact interactive inquiry cards.
 */
export function InquiriesTable({
  locale,
  inquiries,
  todayDate,
  currentTimeHHmm,
  onSelectInquiry,
}: {
  locale: Locale;
  inquiries: DeskInquiryRecord[];
  todayDate: string;
  currentTimeHHmm: string;
  onSelectInquiry: (inquiry: DeskInquiryRecord) => void;
}) {
  const head = portalTableClasses.headCell;
  const cell = portalTableClasses.bodyCell;

  return (
    <div>
      <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase 2xl:whitespace-nowrap">
            <th scope="col" className={`${head} px-3.5`}>
              Person &amp; contact
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Inquiry date
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Type &amp; subject
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Interested plan
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Status
            </th>
            <th scope="col" className={`${head} px-2.5`}>
              Next follow-up
            </th>
            <th scope="col" className={`${head} w-10 px-3.5 text-right`}>
              <span className="sr-only">Open inquiry details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {inquiries.map((inq) => (
            <tr key={inq.id} onClick={() => onSelectInquiry(inq)} className="group cursor-pointer">
              <td className={`${cell} px-3.5 py-3`}>
                <p className="group-hover:text-brand-300 text-sm font-semibold text-white">
                  {inq.fullName}
                </p>
                <p className="mt-0.5 font-mono text-xs text-white/70">{inq.phone}</p>
                {inq.email && <p className="truncate text-xs text-white/50">{inq.email}</p>}
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap tabular-nums`}>
                <p className="text-sm text-white/90">{formatShortDate(inq.inquiryDate, locale)}</p>
                <p className="text-xs text-white/55">{inq.branchName}</p>
              </td>

              <td className={`${cell} max-w-[15rem] px-2.5 py-3`}>
                <p className="text-xs font-semibold tracking-wide text-white/65 uppercase">
                  {DESK_INQUIRY_TYPE_LABELS[inq.inquiryType]}
                </p>
                <p className="mt-0.5 truncate text-sm text-white/90">{inq.subject}</p>
              </td>

              <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                {inq.interestedPlanName ?? <span className="text-white/40">—</span>}
              </td>

              <td className={`${cell} px-2.5 py-3 whitespace-nowrap`}>
                <InquiryStatusFlag status={inq.status} />
                {inq.convertedMemberCode && (
                  <p className="text-brand-400 mt-0.5 font-mono text-[11px]">
                    {inq.convertedMemberCode}
                  </p>
                )}
              </td>

              <td className={`${cell} px-2.5 py-3`}>
                <NextFollowUpCell
                  inquiry={inq}
                  todayDate={todayDate}
                  currentTimeHHmm={currentTimeHHmm}
                  locale={locale}
                />
              </td>

              <td className={`${cell} w-10 px-3.5 py-3 text-right`}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectInquiry(inq);
                  }}
                  aria-label={`Open inquiry details for ${inq.fullName}`}
                  className="focus-visible:outline-brand-400 grid size-7 place-items-center text-white/55 transition-transform group-hover:translate-x-0.5 group-hover:text-white focus-visible:outline-2"
                >
                  <ChevronRightIcon className="size-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-2.5 md:hidden">
        {inquiries.map((inq) => {
          const next = getNextFollowUpSummary(inq, todayDate, currentTimeHHmm);
          return (
            <li key={inq.id}>
              <button
                type="button"
                onClick={() => onSelectInquiry(inq)}
                className="focus-visible:outline-brand-400 flex w-full items-start justify-between gap-3 border border-white/15 bg-black/45 px-3.5 py-3 text-left transition-colors hover:border-white/25 hover:bg-black/60 focus-visible:outline-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-white">
                      {inq.fullName}
                    </span>
                    <InquiryStatusFlag status={inq.status} />
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-white/65">
                    {inq.phone}
                    {inq.email ? ` · ${inq.email}` : ''}
                  </p>
                  <p className="mt-1.5 truncate text-xs font-medium text-white/85">
                    {DESK_INQUIRY_TYPE_LABELS[inq.inquiryType]} · {inq.subject}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/55">
                    <span>{formatShortDate(inq.inquiryDate, locale)}</span>
                    {inq.interestedPlanName && <span>{inq.interestedPlanName}</span>}
                    {next && (
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          next.isOverdue ? 'font-medium text-red-200' : 'text-amber-200'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-1.5 rounded-full ${
                            next.isOverdue ? 'bg-red-500' : 'bg-amber-400'
                          }`}
                        />
                        {next.isOverdue ? 'Overdue' : 'Follow-up'}{' '}
                        {formatShortDate(next.followUp.dueDate, locale)} {next.followUp.dueTime}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRightIcon className="mt-2 size-4 shrink-0 text-white/45" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
