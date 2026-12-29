'use client';

import { useId, useMemo, useState, useTransition } from 'react';
import {
  DeskMemberRegistrationFullPage,
  DeskMemberRegistrationSidePanel,
} from '@/features/desk/members/components/desk-member-registration-form';
import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalPagination } from '@/shared/layout/portal/portal-table-parts';
import { paginate } from '@/shared/lib/paginate';
import { CloseIcon, MessageIcon, SearchIcon } from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import {
  addDeskInquiryNoteAction,
  completeDeskFollowUpAction,
  convertDeskInquiryToMemberAction,
  rescheduleDeskFollowUpAction,
  scheduleDeskFollowUpAction,
  updateDeskInquiryStatusAction,
} from '../actions';
import {
  DEFAULT_DESK_INQUIRIES_QUERY,
  DESK_INQUIRIES_PAGE_SIZE,
  DESK_INQUIRY_STATUS_TABS,
  applyDeskInquiriesQuery,
  countDeskInquiries,
} from '../lib/desk-inquiries-rules';
import type {
  DeskInquiriesFilter,
  DeskInquiriesPageData,
  DeskInquiriesQuery,
  DeskInquiryRecord,
  DeskInquiryStatus,
} from '../types/desk-inquiries.types';
import { InquiriesTable } from './inquiries-table';
import { InquiryDetailsFullPage, InquiryDetailsSidePanel } from './inquiry-details-panel';

function resolveInitialQuery(rawTab?: string): DeskInquiriesQuery {
  if (rawTab === 'list' || rawTab === 'expiring') {
    return { ...DEFAULT_DESK_INQUIRIES_QUERY, followUpsDueOnly: true };
  }
  return DEFAULT_DESK_INQUIRIES_QUERY;
}

export function DeskInquiriesWorkspace({
  locale,
  initialData,
  initialTab,
}: {
  locale: Locale;
  initialData: DeskInquiriesPageData;
  initialTab?: string;
}) {
  const searchId = useId();
  const isDesktop = useMediaQuery('(min-width: 48rem)');

  const [syncedData, setSyncedData] = useState(initialData);
  const [inquiries, setInquiries] = useState<DeskInquiryRecord[]>(initialData.inquiries);

  if (syncedData !== initialData) {
    setSyncedData(initialData);
    setInquiries(initialData.inquiries);
  }

  const [query, setQuery] = useState<DeskInquiriesQuery>(() => resolveInitialQuery(initialTab));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [convertingInquiryId, setConvertingInquiryId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isBusy, startTransition] = useTransition();

  const counts = useMemo(
    () => countDeskInquiries(inquiries, initialData.todayDate, initialData.currentTimeHHmm),
    [inquiries, initialData.todayDate, initialData.currentTimeHHmm]
  );

  const matching = useMemo(
    () =>
      applyDeskInquiriesQuery(inquiries, query, initialData.todayDate, initialData.currentTimeHHmm),
    [inquiries, query, initialData.todayDate, initialData.currentTimeHHmm]
  );

  const paged = useMemo(
    () => paginate(matching, query.page, DESK_INQUIRIES_PAGE_SIZE),
    [matching, query.page]
  );

  const selectedInquiry = useMemo(
    () => (selectedId ? (inquiries.find((i) => i.id === selectedId) ?? null) : null),
    [inquiries, selectedId]
  );

  const convertingInquiry = useMemo(
    () =>
      convertingInquiryId ? (inquiries.find((i) => i.id === convertingInquiryId) ?? null) : null,
    [inquiries, convertingInquiryId]
  );

  const applyMutationResult = (res: {
    ok: boolean;
    inquiry?: DeskInquiryRecord;
    message: string;
  }) => {
    if (!res.ok || !res.inquiry) {
      setActionError(res.message);
      return;
    }
    setInquiries((prev) => prev.map((i) => (i.id === res.inquiry!.id ? res.inquiry! : i)));
    setStatusNotice(res.message);
  };

  const handleUpdateStatus = (
    inquiryId: string,
    status: Exclude<DeskInquiryStatus, 'CONVERTED'>
  ) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await updateDeskInquiryStatusAction({ locale, inquiryId, status });
        applyMutationResult(res);
      } catch {
        setActionError('Unable to update inquiry status right now.');
      }
    });
  };

  const handleAddNote = (inquiryId: string, body: string) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await addDeskInquiryNoteAction({ locale, inquiryId, body });
        applyMutationResult(res);
      } catch {
        setActionError('Unable to save note right now.');
      }
    });
  };

  const handleScheduleFollowUp = (
    inquiryId: string,
    dueDate: string,
    dueTime: string,
    note: string
  ) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await scheduleDeskFollowUpAction({
          locale,
          inquiryId,
          dueDate,
          dueTime,
          note,
        });
        applyMutationResult(res);
      } catch {
        setActionError('Unable to schedule follow-up right now.');
      }
    });
  };

  const handleRescheduleFollowUp = (
    inquiryId: string,
    followUpId: string,
    dueDate: string,
    dueTime: string,
    note?: string
  ) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await rescheduleDeskFollowUpAction({
          locale,
          inquiryId,
          followUpId,
          dueDate,
          dueTime,
          note,
        });
        applyMutationResult(res);
      } catch {
        setActionError('Unable to reschedule follow-up right now.');
      }
    });
  };

  const handleCompleteFollowUp = (inquiryId: string, followUpId: string) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await completeDeskFollowUpAction({ locale, inquiryId, followUpId });
        applyMutationResult(res);
      } catch {
        setActionError('Unable to update follow-up right now.');
      }
    });
  };

  const handleMemberRegistered = (created: DeskMemberRecord) => {
    if (!convertingInquiryId) return;
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await convertDeskInquiryToMemberAction({
          locale,
          inquiryId: convertingInquiryId,
          memberId: created.id,
          memberCode: created.memberCode,
          memberName: created.fullName,
        });
        applyMutationResult(res);
      } catch {
        setActionError('Member was registered, but inquiry status update failed.');
      }
    });
  };

  const startRegistrationConversion = (inquiry: DeskInquiryRecord) => {
    setActionError(null);
    setSelectedId(inquiry.id);
    setConvertingInquiryId(inquiry.id);
    if (!isDesktop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const conversionInitialValues = useMemo(() => {
    if (!convertingInquiry) return undefined;
    const matchedBranch =
      initialData.branchOptions.find((b) => b.id === convertingInquiry.branchId) ??
      initialData.branchOptions.find((b) => b.name === convertingInquiry.branchName) ??
      initialData.branchOptions[0];
    return {
      fullName: convertingInquiry.fullName,
      phone: convertingInquiry.phone,
      email: convertingInquiry.email ?? '',
      branchId: matchedBranch?.id ?? '',
      inviteMethod: (convertingInquiry.email ? 'EMAIL' : 'PHONE') as 'PHONE' | 'EMAIL',
      sellPlan: false,
    };
  }, [convertingInquiry, initialData.branchOptions]);

  // Mobile (< md) full-page sub-views without modals
  if (!isDesktop && convertingInquiry) {
    return (
      <DeskMemberRegistrationFullPage
        locale={locale}
        branchOptions={initialData.branchOptions}
        planOptions={initialData.planOptions}
        trainerOptions={initialData.trainerOptions}
        includePlanOption={false}
        backLabel="Back to Inquiry"
        initialValues={conversionInitialValues}
        onMemberRegistered={handleMemberRegistered}
        onClose={() => setConvertingInquiryId(null)}
      />
    );
  }

  if (!isDesktop && selectedInquiry) {
    return (
      <InquiryDetailsFullPage
        locale={locale}
        todayDate={initialData.todayDate}
        currentTimeHHmm={initialData.currentTimeHHmm}
        inquiry={selectedInquiry}
        isBusy={isBusy}
        errorMessage={actionError}
        onUpdateStatus={handleUpdateStatus}
        onAddNote={handleAddNote}
        onScheduleFollowUp={handleScheduleFollowUp}
        onRescheduleFollowUp={handleRescheduleFollowUp}
        onCompleteFollowUp={handleCompleteFollowUp}
        onStartConvertMember={startRegistrationConversion}
        onClose={() => {
          setSelectedId(null);
          setActionError(null);
        }}
      />
    );
  }

  const isFiltered =
    query.search.trim().length > 0 || query.status !== 'all' || query.followUpsDueOnly;

  return (
    <div className="space-y-6 py-1 sm:py-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/80">
          Track prospective member inquiries, manage scheduled follow-ups, and register ready leads.
        </p>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="border-brand-400/35 bg-brand-400/10 flex items-center justify-between gap-3 border px-3.5 py-2.5 text-xs text-white"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Dismiss message"
            className="text-white/60 hover:text-white"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}

      {/* Search, Status Filters & Pending/Overdue Follow-ups Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Filter inquiries by status"
            className="flex flex-wrap gap-1.5"
          >
            {DESK_INQUIRY_STATUS_TABS.map((tab) => {
              const active = query.status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      status: tab.value as DeskInquiriesFilter,
                      page: 1,
                    }))
                  }
                  className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-medium transition-colors focus-visible:outline-2 ${
                    active
                      ? 'border-brand-400/60 bg-brand-400/15 text-brand-300'
                      : 'border-white/15 bg-black/45 text-white/75 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-white/50 tabular-nums">
                    {counts.statusCounts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={query.followUpsDueOnly}
            onClick={() =>
              setQuery((current) => ({
                ...current,
                followUpsDueOnly: !current.followUpsDueOnly,
                page: 1,
              }))
            }
            className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-2 border px-3 text-xs font-medium transition-colors focus-visible:outline-2 ${
              query.followUpsDueOnly
                ? 'border-red-400/60 bg-red-500/15 text-red-100'
                : 'border-white/15 bg-black/45 text-white/80 hover:border-white/30 hover:text-white'
            }`}
          >
            {counts.overdueFollowUps > 0 && (
              <span aria-hidden="true" className="size-1.5 rounded-full bg-red-500" />
            )}
            <span>Follow-ups due</span>
            <span className="text-white/60 tabular-nums">{counts.followUpsDue}</span>
          </button>
        </div>

        <div className="relative min-w-0 lg:w-72">
          <label htmlFor={searchId} className="sr-only">
            Search inquiries by name, phone, email, plan, or subject
          </label>
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
          />
          <input
            id={searchId}
            type="search"
            value={query.search}
            onChange={(event) =>
              setQuery((current) => ({ ...current, search: event.target.value, page: 1 }))
            }
            placeholder="Name, phone, plan, or subject"
            autoComplete="off"
            className={`${portalField} w-full pr-3 pl-9`}
          />
        </div>
      </div>

      {/* Inquiries Table / Empty State */}
      {matching.length === 0 ? (
        <div className={`${portalGlassPanel} px-6 py-12 text-center`}>
          <span className="mx-auto grid size-10 place-items-center border border-white/20 bg-white/10">
            <MessageIcon className="size-5 text-white/75" />
          </span>
          <p className="mt-3 text-sm font-semibold text-white">
            {isFiltered
              ? 'No inquiries match your selected filter or search.'
              : 'No prospective inquiries recorded yet.'}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={() => setQuery(DEFAULT_DESK_INQUIRIES_QUERY)}
              className={`${portalQuietButton} mt-4`}
            >
              <CloseIcon className="size-4" />
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <InquiriesTable
            locale={locale}
            inquiries={paged.items}
            todayDate={initialData.todayDate}
            currentTimeHHmm={initialData.currentTimeHHmm}
            onSelectInquiry={(inq) => {
              setActionError(null);
              setSelectedId(inq.id);
            }}
          />
          <PortalPagination
            page={paged.page}
            totalPages={paged.totalPages}
            totalItems={paged.totalItems}
            pageSize={paged.pageSize}
            onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
          />
        </>
      )}

      {/* Large-screen side panels */}
      {isDesktop && (
        <>
          <InquiryDetailsSidePanel
            open={selectedInquiry !== null && convertingInquiry === null}
            locale={locale}
            todayDate={initialData.todayDate}
            currentTimeHHmm={initialData.currentTimeHHmm}
            inquiry={selectedInquiry}
            isBusy={isBusy}
            errorMessage={actionError}
            onUpdateStatus={handleUpdateStatus}
            onAddNote={handleAddNote}
            onScheduleFollowUp={handleScheduleFollowUp}
            onRescheduleFollowUp={handleRescheduleFollowUp}
            onCompleteFollowUp={handleCompleteFollowUp}
            onStartConvertMember={startRegistrationConversion}
            onClose={() => {
              setSelectedId(null);
              setActionError(null);
            }}
          />

          {convertingInquiry && (
            <DeskMemberRegistrationSidePanel
              key={convertingInquiry.id}
              locale={locale}
              branchOptions={initialData.branchOptions}
              planOptions={initialData.planOptions}
              trainerOptions={initialData.trainerOptions}
              includePlanOption={false}
              initialValues={conversionInitialValues}
              onMemberRegistered={handleMemberRegistered}
              onClose={() => setConvertingInquiryId(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
