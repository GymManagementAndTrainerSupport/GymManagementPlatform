'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPageTitle,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  CloseIcon,
  PlusIcon,
  UserPlusIcon,
} from '@/shared/ui/icons';
import { addDaysIso } from '@/shared/utils/calendar-week';
import { formatLongDate, formatShortDate } from '@/shared/utils/format-date';
import {
  DESK_INQUIRY_SOURCE_LABELS,
  DESK_INQUIRY_STATUS_META,
  DESK_INQUIRY_TYPE_LABELS,
  MANUAL_INQUIRY_STATUSES,
  isFollowUpOverdue,
} from '../lib/desk-inquiries-rules';
import type {
  DeskInquiryFollowUp,
  DeskInquiryRecord,
  DeskInquiryStatus,
} from '../types/desk-inquiries.types';
import { InquiryStatusFlag } from './inquiry-status-flag';

const LABEL_CLASS = 'text-[10px] font-semibold tracking-[0.08em] text-white/55 uppercase';
const SECTION_CLASS = 'text-brand-400 text-[11px] font-semibold tracking-[0.12em] uppercase';

function formatTimestamp(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function InquiryDetailsBody({
  locale,
  todayDate,
  currentTimeHHmm,
  inquiry,
  isBusy,
  errorMessage,
  onUpdateStatus,
  onAddNote,
  onScheduleFollowUp,
  onRescheduleFollowUp,
  onCompleteFollowUp,
  onStartConvertMember,
}: {
  locale: Locale;
  todayDate: string;
  currentTimeHHmm: string;
  inquiry: DeskInquiryRecord;
  isBusy: boolean;
  errorMessage: string | null;
  onUpdateStatus: (inquiryId: string, status: Exclude<DeskInquiryStatus, 'CONVERTED'>) => void;
  onAddNote: (inquiryId: string, body: string) => void;
  onScheduleFollowUp: (inquiryId: string, dueDate: string, dueTime: string, note: string) => void;
  onRescheduleFollowUp: (
    inquiryId: string,
    followUpId: string,
    dueDate: string,
    dueTime: string,
    note?: string
  ) => void;
  onCompleteFollowUp: (inquiryId: string, followUpId: string) => void;
  onStartConvertMember: (inquiry: DeskInquiryRecord) => void;
}) {
  const id = useId();
  const tomorrowIso = useMemo(() => addDaysIso(todayDate, 1), [todayDate]);

  const [syncedUpdatedAt, setSyncedUpdatedAt] = useState(inquiry.updatedAt);
  const [syncedId, setSyncedId] = useState(inquiry.id);

  const [noteInput, setNoteInput] = useState('');
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [dueDate, setDueDate] = useState(tomorrowIso);
  const [dueTime, setDueTime] = useState('10:00');
  const [followUpNote, setFollowUpNote] = useState('');

  const [editingFollowUpId, setEditingFollowUpId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editNote, setEditNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (syncedId !== inquiry.id || syncedUpdatedAt !== inquiry.updatedAt) {
    setSyncedId(inquiry.id);
    setSyncedUpdatedAt(inquiry.updatedAt);
    setNoteInput('');
    setShowScheduleForm(false);
    setFollowUpNote('');
    setEditingFollowUpId(null);
    setLocalError(null);
  }

  const orderedFollowUps = useMemo(() => {
    return [...inquiry.followUps].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'PENDING' ? -1 : 1;
      const aOver = isFollowUpOverdue(a, todayDate, currentTimeHHmm);
      const bOver = isFollowUpOverdue(b, todayDate, currentTimeHHmm);
      if (aOver !== bOver) return aOver ? -1 : 1;
      return `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`);
    });
  }, [inquiry.followUps, todayDate, currentTimeHHmm]);

  const handleAddNoteSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (trimmed.length < 2) {
      setLocalError('Enter a note of at least 2 characters.');
      return;
    }
    setLocalError(null);
    onAddNote(inquiry.id, trimmed);
  };

  const handleScheduleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (followUpNote.trim().length < 2) {
      setLocalError('Enter a follow-up reason or note (at least 2 characters).');
      return;
    }
    setLocalError(null);
    onScheduleFollowUp(inquiry.id, dueDate, dueTime, followUpNote.trim());
  };

  const openReschedule = (followUp: DeskInquiryFollowUp) => {
    setEditingFollowUpId(followUp.id);
    setEditDate(followUp.dueDate);
    setEditTime(followUp.dueTime);
    setEditNote(followUp.note);
    setLocalError(null);
  };

  const handleRescheduleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingFollowUpId) return;
    if (editNote.trim().length < 2) {
      setLocalError('Enter a follow-up note of at least 2 characters.');
      return;
    }
    setLocalError(null);
    onRescheduleFollowUp(inquiry.id, editingFollowUpId, editDate, editTime, editNote.trim());
  };

  const displayError = localError ?? errorMessage;
  const canConvert = inquiry.status !== 'CONVERTED' && inquiry.status !== 'CLOSED';

  return (
    <div className="space-y-5">
      {/* Header & Register Member CTA */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0">
          <InquiryStatusFlag status={inquiry.status} />
          <h3 className="mt-2 text-lg font-semibold text-white">{inquiry.fullName}</h3>
          <p className="mt-0.5 text-xs text-white/65">
            {DESK_INQUIRY_SOURCE_LABELS[inquiry.source]} · {inquiry.branchName} ·{' '}
            {formatLongDate(inquiry.inquiryDate, locale)}
          </p>
        </div>

        {canConvert && (
          <button
            type="button"
            onClick={() => onStartConvertMember(inquiry)}
            disabled={isBusy}
            className={`${portalPrimaryButton} !h-9 shrink-0 px-3.5 text-xs`}
          >
            <UserPlusIcon className="size-4" />
            Register Member
          </button>
        )}
      </div>

      {/* Converted Member Reference */}
      {inquiry.status === 'CONVERTED' && (
        <div className="border-brand-400/40 bg-brand-400/10 flex flex-wrap items-center justify-between gap-3 border p-3.5">
          <div>
            <p className="text-brand-300 text-[11px] font-semibold tracking-[0.08em] uppercase">
              Converted to Member
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {inquiry.fullName}{' '}
              {inquiry.convertedMemberCode && (
                <span className="text-brand-400 font-mono text-xs">
                  ({inquiry.convertedMemberCode})
                </span>
              )}
            </p>
          </div>
          {inquiry.convertedMemberCode && (
            <Link
              href={`/${locale}/desk/sales?mode=sell&memberCode=${encodeURIComponent(inquiry.convertedMemberCode)}`}
              className={`${portalQuietButton} !h-8 px-3 text-xs`}
            >
              Go to Sales
            </Link>
          )}
        </div>
      )}

      {/* Personal & Contact Info */}
      <section className="space-y-2">
        <p className={SECTION_CLASS}>Contact &amp; Original Inquiry</p>
        <div className="space-y-3 border border-white/15 bg-black/40 p-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className={LABEL_CLASS}>Phone</p>
              <p className="mt-0.5 font-mono text-sm text-white">{inquiry.phone}</p>
            </div>
            <div>
              <p className={LABEL_CLASS}>Email</p>
              <p className="mt-0.5 truncate text-sm text-white/85">{inquiry.email ?? '—'}</p>
            </div>
            <div>
              <p className={LABEL_CLASS}>Inquiry type</p>
              <p className="mt-0.5 text-sm text-white">
                {DESK_INQUIRY_TYPE_LABELS[inquiry.inquiryType]}
              </p>
            </div>
            <div>
              <p className={LABEL_CLASS}>Interested plan</p>
              <p className="mt-0.5 text-sm text-white/90">
                {inquiry.interestedPlanName ?? 'Not specified'}
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 pt-2.5">
            <p className={LABEL_CLASS}>Subject &amp; message</p>
            <p className="mt-1 text-sm font-medium text-white">{inquiry.subject}</p>
            <p className="mt-1 text-sm leading-relaxed text-white/75">{inquiry.message}</p>
          </div>
        </div>
      </section>

      {/* Update Status */}
      {inquiry.status !== 'CONVERTED' && (
        <section className="space-y-2">
          <p className={SECTION_CLASS}>Update Status</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {MANUAL_INQUIRY_STATUSES.map((statusOption) => {
              const active = inquiry.status === statusOption;
              return (
                <button
                  key={statusOption}
                  type="button"
                  disabled={isBusy || active}
                  aria-pressed={active}
                  onClick={() => onUpdateStatus(inquiry.id, statusOption)}
                  className={`focus-visible:outline-brand-400 border px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 disabled:cursor-default ${
                    active
                      ? 'border-brand-400/60 bg-brand-400/15 text-brand-300'
                      : 'border-white/15 bg-black/40 text-white/75 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {DESK_INQUIRY_STATUS_META[statusOption].label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {displayError && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-rose-300" />
          <span>{displayError}</span>
        </p>
      )}

      {/* Scheduled Follow-ups */}
      <section className="space-y-3 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className={SECTION_CLASS}>Follow-ups ({inquiry.followUps.length})</p>
          {inquiry.status !== 'CONVERTED' && (
            <button
              type="button"
              onClick={() => {
                setShowScheduleForm((v) => !v);
                setDueDate(tomorrowIso);
                setDueTime('10:00');
                setLocalError(null);
              }}
              className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold"
            >
              <PlusIcon className="size-3.5" />
              {showScheduleForm ? 'Cancel' : 'Schedule Follow-up'}
            </button>
          )}
        </div>

        {showScheduleForm && (
          <form
            onSubmit={handleScheduleSubmit}
            className="space-y-3 border border-white/20 bg-black/50 p-3.5"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-fu-date`} className={`mb-1 block ${LABEL_CLASS}`}>
                  Date
                </label>
                <input
                  id={`${id}-fu-date`}
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`${portalField} !h-9 w-full px-2.5 text-sm`}
                />
              </div>
              <div>
                <label htmlFor={`${id}-fu-time`} className={`mb-1 block ${LABEL_CLASS}`}>
                  Time
                </label>
                <input
                  id={`${id}-fu-time`}
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className={`${portalField} !h-9 w-full px-2.5 text-sm`}
                />
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-fu-note`} className={`mb-1 block ${LABEL_CLASS}`}>
                Follow-up Note / Reason
              </label>
              <input
                id={`${id}-fu-note`}
                type="text"
                maxLength={240}
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
                placeholder="e.g. Confirm morning tour & preferred start date"
                className={`${portalField} !h-9 w-full px-2.5 text-sm`}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isBusy}
                className={`${portalPrimaryButton} !h-8 px-3 text-xs`}
              >
                {isBusy ? 'Saving…' : 'Save Follow-up'}
              </button>
            </div>
          </form>
        )}

        {orderedFollowUps.length === 0 ? (
          <p className="border border-white/10 bg-black/30 px-3 py-3 text-xs text-white/55">
            No follow-ups scheduled yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {orderedFollowUps.map((fu) => {
              const overdue = isFollowUpOverdue(fu, todayDate, currentTimeHHmm);
              const isEditing = editingFollowUpId === fu.id;

              return (
                <li
                  key={fu.id}
                  className={`border p-3 ${
                    fu.status === 'COMPLETED'
                      ? 'border-white/10 bg-black/25 opacity-65'
                      : overdue
                        ? 'border-red-500/40 bg-red-500/10'
                        : 'border-white/15 bg-black/40'
                  }`}
                >
                  {isEditing ? (
                    <form onSubmit={handleRescheduleSubmit} className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          aria-label="Reschedule date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className={`${portalField} !h-8 w-full px-2 text-xs`}
                        />
                        <input
                          type="time"
                          aria-label="Reschedule time"
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                          className={`${portalField} !h-8 w-full px-2 text-xs`}
                        />
                      </div>
                      <input
                        type="text"
                        aria-label="Reschedule note"
                        maxLength={240}
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        className={`${portalField} !h-8 w-full px-2 text-xs`}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingFollowUpId(null)}
                          className={`${portalQuietButton} !h-7 px-2.5 text-xs`}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isBusy}
                          className={`${portalPrimaryButton} !h-7 px-2.5 text-xs`}
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs font-medium">
                          {fu.status === 'COMPLETED' ? (
                            <span className="text-brand-400 inline-flex items-center gap-1">
                              <CheckIcon className="size-3.5" />
                              Completed
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 ${
                                overdue ? 'text-red-200' : 'text-amber-200'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`size-1.5 rounded-full ${
                                  overdue ? 'bg-red-500' : 'bg-amber-400'
                                }`}
                              />
                              {overdue ? 'Overdue' : 'Pending'}
                            </span>
                          )}
                          <span className="font-mono text-white/75 tabular-nums">
                            {formatShortDate(fu.dueDate, locale)} · {fu.dueTime}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-white/90">{fu.note}</p>
                      </div>

                      {fu.status === 'PENDING' && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onCompleteFollowUp(inquiry.id, fu.id)}
                            disabled={isBusy}
                            className="focus-visible:outline-brand-400 hover:border-brand-400/50 hover:text-brand-300 inline-flex h-7 items-center gap-1 border border-white/15 px-2 text-xs text-white/85 focus-visible:outline-2"
                          >
                            <CheckIcon className="size-3.5" />
                            Done
                          </button>
                          <button
                            type="button"
                            onClick={() => openReschedule(fu)}
                            disabled={isBusy}
                            className="focus-visible:outline-brand-400 inline-flex h-7 items-center border border-white/15 px-2 text-xs text-white/75 hover:border-white/30 hover:text-white focus-visible:outline-2"
                          >
                            Reschedule
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Notes & Interaction History */}
      <section className="space-y-3 border-t border-white/10 pt-4">
        <p className={SECTION_CLASS}>Notes &amp; Interaction History</p>

        <form onSubmit={handleAddNoteSubmit} className="flex gap-2">
          <label htmlFor={`${id}-add-note`} className="sr-only">
            Add inquiry note
          </label>
          <input
            id={`${id}-add-note`}
            type="text"
            maxLength={500}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Add a call log, tour note, or update..."
            className={`${portalField} !h-9 min-w-0 flex-1 px-3 text-sm`}
          />
          <button
            type="submit"
            disabled={isBusy}
            className={`${portalQuietButton} !h-9 shrink-0 px-3 text-xs`}
          >
            Add Note
          </button>
        </form>

        {inquiry.notes.length === 0 ? (
          <p className="text-xs text-white/50">No notes recorded yet.</p>
        ) : (
          <ul className="space-y-2">
            {inquiry.notes.map((entry) => (
              <li
                key={entry.id}
                className="border-l-2 border-white/20 bg-black/30 py-2 pr-3 pl-3 text-xs"
              >
                <p className="text-sm text-white/90">{entry.body}</p>
                <p className="mt-1 text-[11px] text-white/50">
                  {entry.createdBy} · {formatTimestamp(entry.createdAt, locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * Large screen (`md+`): right-anchored side panel for Inquiry Details & Follow-ups.
 */
export function InquiryDetailsSidePanel({
  open,
  locale,
  todayDate,
  currentTimeHHmm,
  inquiry,
  isBusy,
  errorMessage,
  onUpdateStatus,
  onAddNote,
  onScheduleFollowUp,
  onRescheduleFollowUp,
  onCompleteFollowUp,
  onStartConvertMember,
  onClose,
}: {
  open: boolean;
  locale: Locale;
  todayDate: string;
  currentTimeHHmm: string;
  inquiry: DeskInquiryRecord | null;
  isBusy: boolean;
  errorMessage: string | null;
  onUpdateStatus: (inquiryId: string, status: Exclude<DeskInquiryStatus, 'CONVERTED'>) => void;
  onAddNote: (inquiryId: string, body: string) => void;
  onScheduleFollowUp: (inquiryId: string, dueDate: string, dueTime: string, note: string) => void;
  onRescheduleFollowUp: (
    inquiryId: string,
    followUpId: string,
    dueDate: string,
    dueTime: string,
    note?: string
  ) => void;
  onCompleteFollowUp: (inquiryId: string, followUpId: string) => void;
  onStartConvertMember: (inquiry: DeskInquiryRecord) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && inquiry && !dialog.open) dialog.showModal();
    if ((!open || !inquiry) && dialog.open) dialog.close();
  }, [open, inquiry]);

  if (!open || !inquiry) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isBusy) onClose();
      }}
      className="font-display border-t-brand-400 m-0 ml-auto h-dvh max-h-dvh w-full max-w-[34rem] overflow-hidden border-t-2 border-l border-white/15 bg-zinc-950 p-0 text-white shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
        <h2 id={titleId} className="font-heading text-xl font-semibold tracking-[0.02em] uppercase">
          Inquiry Details
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close inquiry details"
          className="focus-visible:outline-brand-400 grid size-9 place-items-center border border-white/15 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <InquiryDetailsBody
          locale={locale}
          todayDate={todayDate}
          currentTimeHHmm={currentTimeHHmm}
          inquiry={inquiry}
          isBusy={isBusy}
          errorMessage={errorMessage}
          onUpdateStatus={onUpdateStatus}
          onAddNote={onAddNote}
          onScheduleFollowUp={onScheduleFollowUp}
          onRescheduleFollowUp={onRescheduleFollowUp}
          onCompleteFollowUp={onCompleteFollowUp}
          onStartConvertMember={onStartConvertMember}
        />
      </div>
    </dialog>
  );
}

/**
 * Small screen (`< md`): full-page view for Inquiry Details without a modal wrapper.
 */
export function InquiryDetailsFullPage(
  props: React.ComponentProps<typeof InquiryDetailsBody> & { onClose: () => void }
) {
  return (
    <div className="space-y-4 py-1">
      <div>
        <button
          type="button"
          onClick={props.onClose}
          disabled={props.isBusy}
          className="focus-visible:outline-brand-400 inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white focus-visible:outline-2"
        >
          <ChevronLeftIcon className="size-4" />
          Back to Inquiries
        </button>
        <h2 className={`${portalPageTitle} mt-3`}>Inquiry Details</h2>
      </div>

      <div className={`${portalGlassPanel} p-4`}>
        <InquiryDetailsBody {...props} />
      </div>
    </div>
  );
}
