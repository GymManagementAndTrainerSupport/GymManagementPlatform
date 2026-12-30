import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMockDeskMembersForTest } from '@/features/desk/members/mocks/desk-members.mock';
import {
  DEFAULT_DESK_APPOINTMENTS_QUERY,
  applyDeskAppointmentsQuery,
  countDeskAppointmentsByFilter,
  getAvailableDeskSlotsForTrainer,
  getAvailableDeskTrainersForDate,
} from '../lib/desk-appointment-rules';
import { resetMockDeskAppointmentsForTest } from '../mocks/desk-appointments.mock';
import * as deskAppointmentsService from '../services/desk-appointments.service';
import {
  DeskAppointmentsUnavailableError,
  bookDeskAppointment,
  getDeskAppointmentsData,
} from '../services/desk-appointments.service';

// Tuesday, 29 Dec 2026 09:00 UTC
const fixedNow = new Date('2026-12-29T09:00:00.000Z');
const TODAY = '2026-12-29';
const TOMORROW = '2026-12-30';
const SUNDAY = '2027-01-03'; // Hanna Coach is off on Sundays

describe('receptionist appointments service, conflict validation, booking, reschedule & cancellation', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskMembersForTest();
    resetMockDeskAppointmentsForTest();
  });

  afterEach(() => {
    resetMockDeskMembersForTest();
    resetMockDeskAppointmentsForTest();
    vi.unstubAllEnvs();
  });

  it('scopes appointments, members, trainers, and branches strictly to active gym and fails closed when mock mode is off', async () => {
    const gymA = await getDeskAppointmentsData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const gymB = await getDeskAppointmentsData({ gymId: 'mock-gym-b', referenceDate: fixedNow });

    expect(gymA.appointments.every((a) => a.gymId === 'mock-gym-a')).toBe(true);
    expect(gymB.appointments.every((a) => a.gymId === 'mock-gym-b')).toBe(true);
    expect(gymA.trainers.some((t) => t.id === 'trainer-a-yonas')).toBe(true);
    expect(gymB.trainers.some((t) => t.id === 'trainer-a-yonas')).toBe(false);

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskAppointmentsData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskAppointmentsUnavailableError);
  });

  it('filters appointments accurately by Today, Upcoming, Completed, Cancelled, and search terms', async () => {
    const data = await getDeskAppointmentsData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const refStartOfDay = new Date(`${TODAY}T00:00:00.000Z`);

    const counts = countDeskAppointmentsByFilter(data.appointments, TODAY, refStartOfDay);
    expect(counts.today).toBeGreaterThanOrEqual(4);
    expect(counts.completed).toBeGreaterThanOrEqual(2);
    expect(counts.cancelled).toBeGreaterThanOrEqual(2);
    expect(counts.upcoming).toBeGreaterThanOrEqual(4);

    const completedRows = applyDeskAppointmentsQuery(
      data.appointments,
      { ...DEFAULT_DESK_APPOINTMENTS_QUERY, filter: 'completed' },
      TODAY,
      refStartOfDay
    );
    expect(completedRows.every((a) => a.status === 'COMPLETED')).toBe(true);

    const cancelledRows = applyDeskAppointmentsQuery(
      data.appointments,
      { ...DEFAULT_DESK_APPOINTMENTS_QUERY, filter: 'cancelled' },
      TODAY,
      refStartOfDay
    );
    expect(cancelledRows.every((a) => a.status === 'CANCELLED' || a.status === 'DECLINED')).toBe(
      true
    );

    const searched = applyDeskAppointmentsQuery(
      data.appointments,
      { ...DEFAULT_DESK_APPOINTMENTS_QUERY, search: 'SGA-1937' },
      TODAY,
      refStartOfDay
    );
    expect(searched.length).toBeGreaterThanOrEqual(1);
    expect(searched.every((a) => a.memberCode === 'SGA-1937')).toBe(true);
  });

  it('shows only branch-available trainers and conflict-free slots for the selected date and member', async () => {
    const data = await getDeskAppointmentsData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const bole = data.branches.find((b) => b.branchName === 'Bole Main Branch')!;

    // On Sunday, Hanna Coach has no windows, so only Yonas Trainer should appear at Bole
    const sundayTrainers = getAvailableDeskTrainersForDate({
      trainers: data.trainers,
      branch: bole,
      dateIso: SUNDAY,
      appointments: data.appointments,
      baselineBusySlots: data.trainerBaselineBusySlots,
      durationMinutes: 60,
      referenceDate: fixedNow,
    });
    expect(sundayTrainers.map((t) => t.trainer.id)).toEqual(['trainer-a-yonas']);

    // Tomorrow at Bole Main Branch, Selamawit (desk-mem-5) & Yonas already have 09:00-10:00 booked
    const yonas = data.trainers.find((t) => t.id === 'trainer-a-yonas')!;
    const yonasTomorrowSlots = getAvailableDeskSlotsForTrainer({
      trainer: yonas,
      branch: bole,
      dateIso: TOMORROW,
      appointments: data.appointments,
      memberId: 'desk-mem-2',
      baselineBusySlots: data.trainerBaselineBusySlots,
      durationMinutes: 60,
      referenceDate: fixedNow,
    });
    expect(yonasTomorrowSlots.some((s) => s.startTime === '09:00')).toBe(false);
    expect(yonasTomorrowSlots.some((s) => s.startTime === '10:00')).toBe(true);
  });

  it('enforces FR-APT-04 rules during booking: active membership, trainer availability, branch hours, and no overlaps', async () => {
    // 1. Expired member blocked
    const expiredBlocked = await bookDeskAppointment(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        memberId: 'desk-mem-11', // Tigist Worku (EXPIRED)
        trainerId: 'trainer-a-yonas',
        branchName: 'Bole Main Branch',
        date: TOMORROW,
        startTime: '10:00',
        endTime: '11:00',
        type: 'TRAINING_SESSION',
        purpose: 'Strength onboarding',
      }
    );
    expect(expiredBlocked.ok).toBe(false);

    // 2. Trainer conflict blocked (Yonas already has 09:00-10:00 with desk-mem-5 tomorrow)
    const trainerConflict = await bookDeskAppointment(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        memberId: 'desk-mem-2',
        trainerId: 'trainer-a-yonas',
        branchName: 'Bole Main Branch',
        date: TOMORROW,
        startTime: '09:00',
        endTime: '10:00',
        type: 'TRAINING_SESSION',
        purpose: 'Strength session',
      }
    );
    expect(trainerConflict.ok).toBe(false);

    // 3. Wrong branch for Tigist Coach (only Kazanchis) blocked
    const wrongBranch = await bookDeskAppointment(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        memberId: 'desk-mem-2',
        trainerId: 'trainer-a-tigist',
        branchName: 'Bole Main Branch',
        date: TOMORROW,
        startTime: '10:00',
        endTime: '11:00',
        type: 'ASSESSMENT',
        purpose: 'Body composition screen',
      }
    );
    expect(wrongBranch.ok).toBe(false);

    // 4. Valid booking succeeds for active member in open slot
    const booked = await bookDeskAppointment(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      {
        memberId: 'desk-mem-2',
        trainerId: 'trainer-a-yonas',
        branchName: 'Bole Main Branch',
        date: TOMORROW,
        startTime: '10:00',
        endTime: '11:00',
        type: 'TRAINING_SESSION',
        purpose: 'Barbell deadlift check-in',
      }
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    expect(booked.appointment.status).toBe('CONFIRMED');
    expect(booked.appointment.bookedBy).toBe('Hana Receptionist');

    // 5. Same member double-booking overlapping slot with Hanna Coach at 10:00-11:00 is blocked
    const memberOverlap = await bookDeskAppointment(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        memberId: 'desk-mem-2',
        trainerId: 'trainer-a-hanna',
        branchName: 'Bole Main Branch',
        date: TOMORROW,
        startTime: '10:00',
        endTime: '11:00',
        type: 'CONSULTATION',
        purpose: 'Recovery consult',
      }
    );
    expect(memberOverlap.ok).toBe(false);
  });

  it('does not expose cancellation or rescheduling mutations for receptionists (SRS FR-APT-03 & FR-APT-05)', () => {
    expect('rescheduleDeskAppointment' in deskAppointmentsService).toBe(false);
    expect('cancelDeskAppointment' in deskAppointmentsService).toBe(false);
  });
});
