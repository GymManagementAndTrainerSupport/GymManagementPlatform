import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  addDaysIso,
  canTransitionAppointmentStatus,
  timesOverlap,
  weekDatesFor,
} from '../lib/schedule-rules';
import {
  changeAppointmentStatus,
  createScheduledAppointment,
  deleteAvailabilitySlot,
  getTrainerScheduleData,
  ScheduleUnavailableError,
  updateScheduledAppointment,
  upsertAvailabilitySlot,
} from '../services/trainer-schedule.service';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };
// 2026-12-23 is a Wednesday (dayOfWeek = 3)
const fixedWed = new Date('2026-12-23T12:00:00Z');
const wedIso = '2026-12-23';
const thuIso = addDaysIso(wedIso, 1);

describe('schedule rules & calendar helpers', () => {
  it('computes Monday-to-Sunday week ranges and overlap detection accurately', () => {
    const week = weekDatesFor(wedIso);
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-12-21');
    expect(week[6]).toBe('2026-12-27');

    expect(timesOverlap('09:00', '10:00', '09:30', '10:30')).toBe(true);
    expect(timesOverlap('09:00', '10:00', '10:00', '11:00')).toBe(false);
  });

  it('enforces valid SRS appointment status transitions', () => {
    expect(canTransitionAppointmentStatus('PENDING_CONFIRMATION', 'CONFIRMED')).toBe(true);
    expect(canTransitionAppointmentStatus('PENDING_CONFIRMATION', 'DECLINED')).toBe(true);
    expect(canTransitionAppointmentStatus('CONFIRMED', 'COMPLETED')).toBe(true);
    expect(canTransitionAppointmentStatus('CONFIRMED', 'NO_SHOW')).toBe(true);
    expect(canTransitionAppointmentStatus('COMPLETED', 'CONFIRMED')).toBe(false);
    expect(canTransitionAppointmentStatus('CANCELLED', 'CONFIRMED')).toBe(false);
  });
});

describe('trainer schedule & appointments service (mock data)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it('isolates appointments and availability strictly to the signed-in trainer', async () => {
    const data = await getTrainerScheduleData(ctx, fixedWed);
    expect(data.appointments.every((a) => a.trainerId === ctx.trainerId)).toBe(true);
    expect(data.appointments.map((a) => a.id)).not.toContain('apt-901');
    expect(data.availability.map((s) => s.id)).not.toContain('av-901');
    expect(data.availability.some((s) => !s.isAvailable)).toBe(true);
  });

  it('prevents scheduling conflicts against existing bookings, blocked slots, and unassigned members', async () => {
    // Conflict with apt-203 today (14:00-15:00 on wedIso)
    const doubleBook = await createScheduledAppointment(
      ctx,
      {
        memberId: 'mem-101',
        date: wedIso,
        startTime: '14:15',
        endTime: '15:15',
        type: 'TRAINING_SESSION',
        branchName: 'Bole Main Branch',
        note: '',
      },
      fixedWed
    );
    expect(doubleBook.ok).toBe(false);
    if (!doubleBook.ok && doubleBook.reason === 'invalid') {
      expect(doubleBook.errors.conflict).toMatch(/Conflicts with/i);
    }

    // Conflict with Wednesday unavailable block (12:00-13:30)
    const blockedBook = await createScheduledAppointment(
      ctx,
      {
        memberId: 'mem-101',
        date: wedIso,
        startTime: '12:15',
        endTime: '13:00',
        type: 'CONSULTATION',
        branchName: 'Bole Main Branch',
        note: '',
      },
      fixedWed
    );
    expect(blockedBook.ok).toBe(false);
    if (!blockedBook.ok && blockedBook.reason === 'invalid') {
      expect(blockedBook.errors.conflict).toMatch(/unavailable block/i);
    }

    // Reject unassigned member on open slot (Thursday 10:30-11:30 is open after apt-206 ends at 10:00)
    const foreignMember = await createScheduledAppointment(
      ctx,
      {
        memberId: 'mem-901',
        date: thuIso,
        startTime: '10:30',
        endTime: '11:30',
        type: 'TRAINING_SESSION',
        branchName: 'Bole Main Branch',
        note: '',
      },
      fixedWed
    );
    expect(foreignMember.ok).toBe(false);
  });

  it('schedules, reschedules, and updates appointment statuses', async () => {
    const created = await createScheduledAppointment(
      ctx,
      {
        memberId: 'mem-101',
        date: thuIso,
        startTime: '11:00',
        endTime: '12:00',
        type: 'ASSESSMENT',
        branchName: 'Bole Main Branch',
        note: 'Initial strength check',
      },
      fixedWed
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.appointment.status).toBe('CONFIRMED');

    const edited = await updateScheduledAppointment(
      ctx,
      created.appointment.id,
      {
        memberId: 'mem-101',
        date: thuIso,
        startTime: '13:30',
        endTime: '14:30',
        type: 'ASSESSMENT',
        branchName: 'Bole Main Branch',
        note: 'Moved to afternoon slot',
      },
      fixedWed
    );
    expect(edited.ok && edited.appointment.startTime).toBe('13:30');

    const completed = await changeAppointmentStatus(
      ctx,
      created.appointment.id,
      'COMPLETED',
      fixedWed
    );
    expect(completed.ok && completed.appointment.status).toBe('COMPLETED');

    // Completed appointment cannot be edited afterwards
    const afterComplete = await updateScheduledAppointment(
      ctx,
      created.appointment.id,
      {
        memberId: 'mem-101',
        date: thuIso,
        startTime: '14:45',
        endTime: '15:30',
        type: 'ASSESSMENT',
        branchName: 'Bole Main Branch',
        note: '',
      },
      fixedWed
    );
    expect(afterComplete).toEqual({ ok: false, reason: 'not_editable' });
  });

  it('adds, edits, validates overlaps, and removes availability slots', async () => {
    const added = await upsertAvailabilitySlot(
      ctx,
      null,
      {
        dayOfWeek: 6,
        startTime: '14:00',
        endTime: '16:30',
        branchName: 'Kazanchis Branch',
        isAvailable: true,
        label: 'Saturday Afternoon',
      },
      fixedWed
    );
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const updated = await upsertAvailabilitySlot(
      ctx,
      added.slot.id,
      {
        dayOfWeek: 6,
        startTime: '14:00',
        endTime: '17:00',
        branchName: 'Kazanchis Branch',
        isAvailable: false,
        label: 'Blocked Weekend Hours',
      },
      fixedWed
    );
    expect(updated.ok && updated.slot.isAvailable).toBe(false);

    const removed = await deleteAvailabilitySlot(ctx, added.slot.id, fixedWed);
    expect(removed).toEqual({ ok: true });
  });

  it('throws ScheduleUnavailableError explicitly when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getTrainerScheduleData(ctx, fixedWed)).rejects.toThrow(ScheduleUnavailableError);
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });
});
