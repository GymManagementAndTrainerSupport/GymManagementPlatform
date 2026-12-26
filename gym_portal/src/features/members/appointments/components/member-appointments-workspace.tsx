'use client';

import { useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CheckIcon, PlusIcon } from '@/shared/ui/icons';
import {
  bookMemberAppointmentAction,
  cancelMemberAppointmentAction,
  rescheduleMemberAppointmentAction,
} from '../actions';
import { splitUpcomingAndPastAppointments } from '../lib/appointment-rules';
import type {
  AppointmentStatus,
  BookAppointmentInput,
  MemberAppointmentRecord,
  MemberAppointmentsPageData,
  RescheduleAppointmentInput,
} from '../types/member-appointments.types';
import { AppointmentDetailsModal } from './appointment-details-modal';
import { AppointmentsList } from './appointments-list';
import { BookAppointmentModal } from './book-appointment-modal';

type HistoryFilter = 'ALL' | Extract<AppointmentStatus, 'COMPLETED' | 'CANCELLED' | 'DECLINED' | 'NO_SHOW'>;

const HISTORY_FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'DECLINED', label: 'Declined' },
  { value: 'NO_SHOW', label: 'No-show' },
];

export function MemberAppointmentsWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberAppointmentsPageData;
}) {
  const [appointments, setAppointments] = useState<MemberAppointmentRecord[]>(
    initialData.appointments
  );
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('ALL');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bookingMode, setBookingMode] = useState<
    { kind: 'closed' } | { kind: 'book' } | { kind: 'reschedule'; target: MemberAppointmentRecord }
  >({ kind: 'closed' });

  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const referenceDate = useMemo(
    () => new Date(initialData.generatedAt),
    [initialData.generatedAt]
  );

  const { upcoming, past } = useMemo(
    () => splitUpcomingAndPastAppointments(appointments, referenceDate),
    [appointments, referenceDate]
  );

  const filteredPast = useMemo(
    () =>
      historyFilter === 'ALL' ? past : past.filter((apt) => apt.status === historyFilter),
    [past, historyFilter]
  );

  const selectedAppointment =
    selectedId ? appointments.find((apt) => apt.id === selectedId) ?? null : null;

  const upsertLocal = (updated: MemberAppointmentRecord) => {
    setAppointments((prev) => {
      const exists = prev.some((item) => item.id === updated.id);
      return exists
        ? prev.map((item) => (item.id === updated.id ? updated : item))
        : [updated, ...prev];
    });
  };

  const handleBook = (input: BookAppointmentInput) => {
    setActionError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const res = await bookMemberAppointmentAction({ locale, ...input });
        if (!res.ok) {
          setActionError(res.message);
          return;
        }
        upsertLocal(res.appointment);
        setBookingMode({ kind: 'closed' });
        setActiveTab('upcoming');
        setNotice(res.message);
      } catch {
        setActionError('Could not submit your booking request right now.');
      }
    });
  };

  const handleReschedule = (input: RescheduleAppointmentInput) => {
    setActionError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const res = await rescheduleMemberAppointmentAction({ locale, ...input });
        if (!res.ok) {
          setActionError(res.message);
          return;
        }
        upsertLocal(res.appointment);
        setBookingMode({ kind: 'closed' });
        setSelectedId(null);
        setActiveTab('upcoming');
        setNotice(res.message);
      } catch {
        setActionError('Could not reschedule this appointment right now.');
      }
    });
  };

  const handleCancel = (appointmentId: string, reason: string) => {
    setActionError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        const res = await cancelMemberAppointmentAction({ locale, appointmentId, reason });
        if (!res.ok) {
          setActionError(res.message);
          return;
        }
        upsertLocal(res.appointment);
        setSelectedId(null);
        setNotice(res.message);
      } catch {
        setActionError('Could not cancel this appointment right now.');
      }
    });
  };

  return (
    <div className="space-y-5 py-1 sm:py-2">
      {/* Compact toolbar: Upcoming / History tabs + Book action on a single line */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Appointment views"
          className="inline-flex shrink-0 rounded border border-white/15 bg-black/40 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upcoming'}
            onClick={() => setActiveTab('upcoming')}
            className={`focus-visible:outline-brand-400 rounded-sm px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap focus-visible:outline-2 motion-safe:transition-colors sm:px-3 sm:py-1.5 sm:text-xs ${
              activeTab === 'upcoming'
                ? 'bg-brand-400 text-black'
                : 'text-white/75 hover:bg-white/5 hover:text-white'
            }`}
          >
            Upcoming ({upcoming.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'past'}
            onClick={() => setActiveTab('past')}
            className={`focus-visible:outline-brand-400 rounded-sm px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap focus-visible:outline-2 motion-safe:transition-colors sm:px-3 sm:py-1.5 sm:text-xs ${
              activeTab === 'past'
                ? 'bg-brand-400 text-black'
                : 'text-white/75 hover:bg-white/5 hover:text-white'
            }`}
          >
            History ({past.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setActionError(null);
            setBookingMode({ kind: 'book' });
          }}
          className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded px-2.5 text-[11px] font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-xs"
        >
          <PlusIcon className="size-3.5" />
          <span>
            Book<span className="hidden min-[390px]:inline"> Appointment</span>
          </span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="border-brand-400/40 bg-brand-400/15 text-brand-200 flex items-center gap-2 rounded border px-4 py-2.5 text-sm font-medium"
        >
          <CheckIcon className="text-brand-300 size-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {activeTab === 'past' && past.length > 0 && (
        <div
          role="group"
          aria-label="Filter past appointments"
          className="flex flex-wrap gap-1.5"
        >
          {HISTORY_FILTERS.map((f) => {
            const active = f.value === historyFilter;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={active}
                onClick={() => setHistoryFilter(f.value)}
                className={`focus-visible:outline-brand-400 rounded border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 motion-safe:transition-colors ${
                  active
                    ? 'border-brand-400/50 bg-brand-400/15 text-brand-200'
                    : 'border-white/15 bg-black/30 text-white/70 hover:border-white/30 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      )}

      <AppointmentsList
        locale={locale}
        appointments={activeTab === 'upcoming' ? upcoming : filteredPast}
        mode={activeTab}
        onSelect={(apt) => {
          setActionError(null);
          setSelectedId(apt.id);
        }}
        onOpenBooking={() => {
          setActionError(null);
          setBookingMode({ kind: 'book' });
        }}
      />

      <AppointmentDetailsModal
        key={selectedAppointment?.id ?? 'none'}
        open={selectedAppointment !== null}
        locale={locale}
        todayDate={initialData.todayDate}
        appointment={selectedAppointment}
        pending={pending}
        actionError={actionError}
        onClose={() => setSelectedId(null)}
        onReschedule={(apt) => {
          setSelectedId(null);
          setActionError(null);
          setBookingMode({ kind: 'reschedule', target: apt });
        }}
        onConfirmCancel={handleCancel}
      />

      <BookAppointmentModal
        key={
          bookingMode.kind === 'reschedule'
            ? `resched-${bookingMode.target.id}`
            : bookingMode.kind === 'book'
              ? 'book'
              : 'closed'
        }
        open={bookingMode.kind !== 'closed'}
        todayDate={initialData.todayDate}
        hasActiveMembership={initialData.hasActiveMembership}
        trainers={initialData.assignedTrainers}
        existingAppointments={appointments}
        rescheduling={bookingMode.kind === 'reschedule' ? bookingMode.target : null}
        pending={pending}
        errorMessage={actionError}
        onClose={() => setBookingMode({ kind: 'closed' })}
        onBook={handleBook}
        onReschedule={handleReschedule}
      />
    </div>
  );
}
