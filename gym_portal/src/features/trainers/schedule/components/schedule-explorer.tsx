'use client';

import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CalendarIcon, CloseIcon, PlusIcon } from '@/shared/ui/icons';
import { pageTitle } from '../../members/components/styles';
import type {
  AvailabilitySlot,
  CalendarViewMode,
  ScheduleData,
  ScheduledAppointment,
  ScheduleTab,
} from '../types/trainer-schedule.types';
import { AppointmentDetailModal } from './appointment-detail-modal';
import { AppointmentsManager } from './appointments-manager';
import { AvailabilityManager } from './availability-manager';
import { ScheduleCalendar } from './schedule-calendar';
import { ScheduleSessionModal } from './schedule-session-modal';
import { primaryButton } from './schedule-status';

const TAB_LABELS: { id: ScheduleTab; label: string }[] = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'availability', label: 'My Availability' },
];

/**
 * Interactive Schedule & Appointments workspace: switches cleanly between Daily/Weekly Schedule,
 * Appointments management, and Weekly Availability.
 */
export function ScheduleExplorer({
  locale,
  initialData,
  initialTab = 'schedule',
  initialAppointmentId = null,
}: {
  locale: Locale;
  initialData: ScheduleData;
  initialTab?: ScheduleTab;
  initialAppointmentId?: string | null;
}) {
  const [appointments, setAppointments] = useState(initialData.appointments);
  const [availability, setAvailability] = useState(initialData.availability);
  const [tab, setTab] = useState<ScheduleTab>(initialTab);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('day');
  const [selectedDate, setSelectedDate] = useState(initialData.todayDate);

  const [detailApt, setDetailApt] = useState<ScheduledAppointment | null>(
    () => initialData.appointments.find((a) => a.id === initialAppointmentId) ?? null
  );
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [editingApt, setEditingApt] = useState<ScheduledAppointment | null>(null);
  const [schedulerDefaultDate, setSchedulerDefaultDate] = useState(initialData.todayDate);
  const [notice, setNotice] = useState<string | null>(null);

  const openNewSession = (dateIso: string = selectedDate) => {
    setEditingApt(null);
    setSchedulerDefaultDate(dateIso);
    setSchedulerOpen(true);
  };

  const handleSavedAppointment = (saved: ScheduledAppointment, isEdit: boolean) => {
    setAppointments((cur) => {
      const next = isEdit ? cur.map((a) => (a.id === saved.id ? saved : a)) : [...cur, saved];
      return next.sort(
        (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
      );
    });
    setSchedulerOpen(false);
    setEditingApt(null);
    setDetailApt(null);
    setSelectedDate(saved.date);
    setNotice(isEdit ? 'Appointment updated.' : `Session scheduled with ${saved.memberName}.`);
  };

  const handleStatusUpdated = (updated: ScheduledAppointment, msg: string) => {
    setAppointments((cur) => cur.map((a) => (a.id === updated.id ? updated : a)));
    setDetailApt(updated);
    setNotice(msg);
  };

  return (
    <div className="py-1 text-white sm:py-2">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={pageTitle}>Schedule &amp; Appointments</h2>
          <p className="mt-1 text-sm text-white/80">
            Manage your coaching availability and schedule sessions with assigned members.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNewSession(selectedDate)}
          className={primaryButton}
        >
          <PlusIcon className="size-4" />
          Schedule Session
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Schedule sections"
        className="mb-5 flex flex-wrap gap-1 border-b border-white/15 pb-3"
      >
        {TAB_LABELS.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`inline-flex h-9 items-center gap-2 border px-3.5 text-xs font-semibold motion-safe:transition-colors ${
              tab === item.id
                ? 'border-brand-400 bg-brand-400 text-black'
                : 'border-white/15 bg-black/40 text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            {item.id === 'schedule' && <CalendarIcon className="size-3.5" />}
            {item.label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className="border-l-brand-400 mb-4 flex items-center justify-between gap-3 border border-l-2 border-white/15 bg-black/65 px-4 py-2.5 text-sm"
        >
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setNotice(null)}
            className="text-white/60 hover:text-white"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}

      {tab === 'schedule' && (
        <ScheduleCalendar
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          selectedDate={selectedDate}
          todayDate={initialData.todayDate}
          onChangeDate={setSelectedDate}
          appointments={appointments}
          availability={availability}
          onOpenAppointment={(apt) => setDetailApt(apt)}
          onScheduleForDate={(dateIso) => openNewSession(dateIso)}
        />
      )}

      {tab === 'appointments' && (
        <AppointmentsManager
          appointments={appointments}
          members={initialData.members}
          onOpenAppointment={(apt) => setDetailApt(apt)}
        />
      )}

      {tab === 'availability' && (
        <AvailabilityManager
          locale={locale}
          availability={availability}
          branches={initialData.branches}
          onChanged={(next: AvailabilitySlot[], msg: string) => {
            setAvailability(next);
            setNotice(msg);
          }}
        />
      )}

      {detailApt && (
        <AppointmentDetailModal
          locale={locale}
          appointment={detailApt}
          onClose={() => setDetailApt(null)}
          onEdit={(apt) => {
            setDetailApt(null);
            setEditingApt(apt);
            setSchedulerDefaultDate(apt.date);
            setSchedulerOpen(true);
          }}
          onUpdated={handleStatusUpdated}
        />
      )}

      {schedulerOpen && (
        <ScheduleSessionModal
          locale={locale}
          members={initialData.members}
          branches={initialData.branches}
          appointments={appointments}
          availability={availability}
          editing={editingApt}
          defaultDate={schedulerDefaultDate}
          onClose={() => {
            setSchedulerOpen(false);
            setEditingApt(null);
          }}
          onSaved={handleSavedAppointment}
        />
      )}
    </div>
  );
}
