'use client';

import { useId, useMemo, useState } from 'react';
import { ChevronRightIcon, CloseIcon, SearchIcon } from '@/shared/ui/icons';
import type { AppointmentStatus } from '../../dashboard/types/trainer-dashboard.types';
import { field, quietButton } from '../../members/components/styles';
import type {
  ScheduleMemberOption,
  ScheduledAppointment,
} from '../types/trainer-schedule.types';
import {
  APPOINTMENT_STATUS_META,
  APPOINTMENT_TYPE_LABELS,
  AppointmentStatusBadge,
  formatIsoDateFull,
} from './schedule-status';

/**
 * Filterable appointments table / mobile cards for viewing, confirming, completing, cancelling,
 * or editing sessions with assigned members.
 */
export function AppointmentsManager({
  appointments,
  members,
  onOpenAppointment,
}: {
  appointments: ScheduledAppointment[];
  members: ScheduleMemberOption[];
  onOpenAppointment: (apt: ScheduledAppointment) => void;
}) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [memberFilter, setMemberFilter] = useState('all');

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return appointments
      .filter(
        (apt) =>
          (!term ||
            apt.memberName.toLowerCase().includes(term) ||
            apt.branchName.toLowerCase().includes(term)) &&
          (statusFilter === 'all' || apt.status === statusFilter) &&
          (memberFilter === 'all' || apt.memberId === memberFilter)
      )
      .sort((a, b) => b.date.localeCompare(a.date) || a.startTime.localeCompare(b.startTime));
  }, [appointments, search, statusFilter, memberFilter]);

  const filtered = search.trim() !== '' || statusFilter !== 'all' || memberFilter !== 'all';

  const edges = 'border-y first:border-l last:border-r';
  const head = `${edges} border-white/20 bg-black/70 py-4 font-semibold`;
  const cell = `${edges} border-white/15 bg-zinc-900/75 group-hover:bg-zinc-800/80 motion-safe:transition-colors`;

  return (
    <div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_13rem_13rem]">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search appointments by member or branch
          </label>
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
          />
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search member or branch"
            autoComplete="off"
            className={`${field} w-full pr-3 pl-9`}
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as AppointmentStatus | 'all')}
          className={`${field} px-3`}
        >
          <option value="all" className="bg-zinc-900">
            All statuses
          </option>
          {(Object.keys(APPOINTMENT_STATUS_META) as AppointmentStatus[]).map((status) => (
            <option key={status} value={status} className="bg-zinc-900">
              {APPOINTMENT_STATUS_META[status].label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by member"
          value={memberFilter}
          onChange={(event) => setMemberFilter(event.target.value)}
          className={`${field} px-3`}
        >
          <option value="all" className="bg-zinc-900">
            All assigned members
          </option>
          {members.map((member) => (
            <option key={member.id} value={member.id} className="bg-zinc-900">
              {member.fullName}
            </option>
          ))}
        </select>
      </div>

      <p className="mb-3 text-sm font-semibold text-white" aria-live="polite">
        {filtered ? (
          <>
            Showing {visible.length} of {appointments.length} appointments
          </>
        ) : (
          <>
            All Appointments <span className="text-white/60">({appointments.length})</span>
          </>
        )}
      </p>

      {visible.length === 0 ? (
        <section className="border border-white/15 bg-zinc-900/75 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">
            {filtered ? 'No appointments match your filters.' : 'No appointments recorded yet.'}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setMemberFilter('all');
              }}
              className={`${quietButton} mt-4`}
            >
              <CloseIcon className="size-4" />
              Clear filters
            </button>
          )}
        </section>
      ) : (
        <>
          <table className="hidden w-full border-separate border-spacing-y-2 text-left md:table">
            <thead>
              <tr className="text-xs font-semibold tracking-[0.08em] text-white/75 uppercase">
                <th scope="col" className={`${head} px-3.5`}>
                  Date &amp; Time
                </th>
                <th scope="col" className={`${head} px-2.5`}>
                  Member
                </th>
                <th scope="col" className={`${head} px-2.5`}>
                  Type
                </th>
                <th scope="col" className={`${head} hidden px-2.5 lg:table-cell`}>
                  Branch
                </th>
                <th scope="col" className={`${head} px-2.5`}>
                  Status
                </th>
                <th scope="col" className={`${head} px-3.5 text-right`}>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((apt) => (
                <tr key={apt.id} className="group">
                  <td className={`${cell} px-3.5 py-3 text-sm whitespace-nowrap text-white`}>
                    <span className="font-semibold">{formatIsoDateFull(apt.date)}</span>
                    <span className="block font-mono text-xs text-white/60">
                      {apt.startTime} – {apt.endTime}
                    </span>
                  </td>
                  <td className={`${cell} px-2.5 py-3 text-sm font-semibold text-white`}>
                    {apt.memberName}
                  </td>
                  <td className={`${cell} px-2.5 py-3 text-sm text-white/85`}>
                    {APPOINTMENT_TYPE_LABELS[apt.type]}
                  </td>
                  <td className={`${cell} hidden px-2.5 py-3 text-sm text-white/80 lg:table-cell`}>
                    {apt.branchName}
                  </td>
                  <td className={`${cell} px-2.5 py-3`}>
                    <AppointmentStatusBadge status={apt.status} />
                  </td>
                  <td className={`${cell} px-3.5 py-3 text-right`}>
                    <button
                      type="button"
                      onClick={() => onOpenAppointment(apt)}
                      className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 border border-white/20 px-3 text-xs font-semibold whitespace-nowrap text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2"
                    >
                      Details
                      <ChevronRightIcon className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="space-y-2 md:hidden">
            {visible.map((apt) => (
              <li key={apt.id}>
                <button
                  type="button"
                  onClick={() => onOpenAppointment(apt)}
                  className="focus-visible:outline-brand-400 flex w-full items-center gap-3 border border-white/15 bg-zinc-900/75 px-3.5 py-3 text-left hover:bg-zinc-800/80 focus-visible:outline-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-white">{apt.memberName}</span>
                    <span className="mt-0.5 block text-xs text-white/65">
                      {formatIsoDateFull(apt.date)} · {apt.startTime}–{apt.endTime}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60">
                      <AppointmentStatusBadge status={apt.status} />
                      <span>{APPOINTMENT_TYPE_LABELS[apt.type]}</span>
                    </span>
                  </span>
                  <ChevronRightIcon className="size-4 shrink-0 text-white/50" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
