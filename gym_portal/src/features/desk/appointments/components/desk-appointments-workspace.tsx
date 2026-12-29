'use client';

import { useId, useMemo, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import {
  portalField,
  portalGlassPanel,
  portalPrimaryButton,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { PortalPagination } from '@/shared/layout/portal/portal-table-parts';
import { paginate } from '@/shared/lib/paginate';
import { CalendarIcon, CloseIcon, PlusIcon, SearchIcon } from '@/shared/ui/icons';
import { useMediaQuery } from '@/shared/ui/use-media-query';
import { bookDeskAppointmentAction } from '../actions';
import {
  DEFAULT_DESK_APPOINTMENTS_QUERY,
  DESK_APPOINTMENTS_PAGE_SIZE,
  DESK_APPOINTMENT_FILTER_TABS,
  applyDeskAppointmentsQuery,
  countDeskAppointmentsByFilter,
} from '../lib/desk-appointment-rules';
import type {
  BookDeskAppointmentInput,
  DeskAppointmentRecord,
  DeskAppointmentsFilter,
  DeskAppointmentsPageData,
  DeskAppointmentsQuery,
} from '../types/desk-appointments.types';
import {
  AppointmentBookingFullPage,
  AppointmentBookingSidePanel,
} from './appointment-booking-panel';
import {
  AppointmentDetailsFullPage,
  AppointmentDetailsSidePanel,
} from './appointment-details-panel';
import { AppointmentsTable } from './appointments-table';

function resolveInitialFilter(raw?: string): DeskAppointmentsFilter {
  if (
    raw === 'today' ||
    raw === 'upcoming' ||
    raw === 'completed' ||
    raw === 'cancelled' ||
    raw === 'all'
  ) {
    return raw;
  }
  return DEFAULT_DESK_APPOINTMENTS_QUERY.filter;
}

export function DeskAppointmentsWorkspace({
  locale,
  initialData,
  initialFilter,
}: {
  locale: Locale;
  initialData: DeskAppointmentsPageData;
  initialFilter?: string;
}) {
  const searchId = useId();
  const isDesktop = useMediaQuery('(min-width: 48rem)');

  const [syncedData, setSyncedData] = useState(initialData);
  const [appointments, setAppointments] = useState<DeskAppointmentRecord[]>(
    initialData.appointments
  );

  if (syncedData !== initialData) {
    setSyncedData(initialData);
    setAppointments(initialData.appointments);
  }

  const [query, setQuery] = useState<DeskAppointmentsQuery>({
    ...DEFAULT_DESK_APPOINTMENTS_QUERY,
    filter: resolveInitialFilter(initialFilter),
  });

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingKey, setBookingKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isBusy, startTransition] = useTransition();

  const refDate = useMemo(
    () => new Date(`${initialData.todayDate}T00:00:00.000Z`),
    [initialData.todayDate]
  );

  const counts = useMemo(
    () => countDeskAppointmentsByFilter(appointments, initialData.todayDate, refDate),
    [appointments, initialData.todayDate, refDate]
  );

  const matching = useMemo(
    () => applyDeskAppointmentsQuery(appointments, query, initialData.todayDate, refDate),
    [appointments, query, initialData.todayDate, refDate]
  );

  const paged = useMemo(
    () => paginate(matching, query.page, DESK_APPOINTMENTS_PAGE_SIZE),
    [matching, query.page]
  );

  const selectedAppointment = useMemo(
    () => (selectedId ? (appointments.find((apt) => apt.id === selectedId) ?? null) : null),
    [appointments, selectedId]
  );

  const updateFilter = <K extends keyof Omit<DeskAppointmentsQuery, 'page'>>(
    key: K,
    value: DeskAppointmentsQuery[K]
  ) => setQuery((current) => ({ ...current, [key]: value, page: 1 }));

  const openBooking = () => {
    setSelectedId(null);
    setActionError(null);
    setBookingKey((k) => k + 1);
    setBookingOpen(true);
    if (!isDesktop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const openDetails = (apt: DeskAppointmentRecord) => {
    setBookingOpen(false);
    setActionError(null);
    setSelectedId(apt.id);
    if (!isDesktop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  const handleBook = (input: BookDeskAppointmentInput) => {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await bookDeskAppointmentAction({ locale, ...input });
        if (!res.ok) {
          setActionError(res.message);
          return;
        }
        setAppointments((prev) => [
          res.appointment,
          ...prev.filter((item) => item.id !== res.appointment.id),
        ]);
        setBookingOpen(false);
        setSelectedId(null);
        setStatusNotice(res.message);
        setQuery((prev) => ({
          ...prev,
          filter:
            prev.filter === 'completed' || prev.filter === 'cancelled' ? 'upcoming' : prev.filter,
          page: 1,
        }));
      } catch {
        setActionError('Unable to book the appointment right now. Please try again.');
      }
    });
  };

  if (!isDesktop && bookingOpen) {
    return (
      <AppointmentBookingFullPage
        key={bookingKey}
        locale={locale}
        todayDate={initialData.todayDate}
        branches={initialData.branches}
        members={initialData.members}
        trainers={initialData.trainers}
        appointments={appointments}
        baselineBusySlots={initialData.trainerBaselineBusySlots}
        isBusy={isBusy}
        errorMessage={actionError}
        onSubmit={handleBook}
        onClose={() => {
          setBookingOpen(false);
          setActionError(null);
        }}
      />
    );
  }

  if (!isDesktop && selectedAppointment) {
    return (
      <AppointmentDetailsFullPage
        locale={locale}
        appointment={selectedAppointment}
        onClose={() => setSelectedId(null)}
      />
    );
  }

  const isFiltered = query.search.trim().length > 0 || query.filter !== 'all';

  return (
    <div className="space-y-6 py-1 sm:py-2">
      {/* Primary Appointments Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/80">
          View branch appointments and book sessions with available trainers.
        </p>

        <button
          type="button"
          onClick={openBooking}
          className={`${portalPrimaryButton} shrink-0 whitespace-nowrap`}
        >
          <PlusIcon className="size-4" />
          Book Appointment
        </button>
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

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter appointments"
          className="flex flex-wrap items-center gap-1.5"
        >
          {DESK_APPOINTMENT_FILTER_TABS.map((tab) => {
            const active = query.filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateFilter('filter', tab.value)}
                className={`focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-medium transition-colors focus-visible:outline-2 ${
                  active
                    ? 'border-brand-400/60 bg-brand-400/15 text-brand-300'
                    : 'border-white/15 bg-black/45 text-white/75 hover:border-white/30 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-white/50 tabular-nums">{counts[tab.value]}</span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-0 lg:w-72">
          <label htmlFor={searchId} className="sr-only">
            Search appointments by member, code, trainer, or purpose
          </label>
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
          />
          <input
            id={searchId}
            type="search"
            value={query.search}
            onChange={(event) => updateFilter('search', event.target.value)}
            placeholder="Member, code, trainer, or purpose"
            autoComplete="off"
            className={`${portalField} w-full pr-3 pl-9`}
          />
        </div>
      </div>

      {/* Appointments Table / Empty State */}
      {matching.length === 0 ? (
        <div className={`${portalGlassPanel} px-6 py-12 text-center`}>
          <span className="mx-auto grid size-10 place-items-center border border-white/20 bg-white/10">
            <CalendarIcon className="size-5 text-white/75" />
          </span>
          <p className="mt-3 text-sm font-semibold text-white">
            {isFiltered
              ? 'No appointments match the selected filter or search.'
              : 'No appointments scheduled yet.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {isFiltered && (
              <button
                type="button"
                onClick={() => setQuery(DEFAULT_DESK_APPOINTMENTS_QUERY)}
                className={portalQuietButton}
              >
                <CloseIcon className="size-4" />
                Clear filters
              </button>
            )}
            <button type="button" onClick={openBooking} className={portalPrimaryButton}>
              <PlusIcon className="size-4" />
              Book Appointment
            </button>
          </div>
        </div>
      ) : (
        <>
          <AppointmentsTable
            locale={locale}
            appointments={paged.items}
            onSelectAppointment={openDetails}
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
          <AppointmentBookingSidePanel
            key={bookingKey}
            open={bookingOpen}
            locale={locale}
            todayDate={initialData.todayDate}
            branches={initialData.branches}
            members={initialData.members}
            trainers={initialData.trainers}
            appointments={appointments}
            baselineBusySlots={initialData.trainerBaselineBusySlots}
            isBusy={isBusy}
            errorMessage={actionError}
            onSubmit={handleBook}
            onClose={() => {
              setBookingOpen(false);
              setActionError(null);
            }}
          />

          <AppointmentDetailsSidePanel
            open={selectedAppointment !== null}
            locale={locale}
            appointment={selectedAppointment}
            onClose={() => setSelectedId(null)}
          />
        </>
      )}
    </div>
  );
}
