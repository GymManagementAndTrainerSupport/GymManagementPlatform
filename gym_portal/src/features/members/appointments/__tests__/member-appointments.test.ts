import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canMemberManageAppointment,
  getAvailableSlotsForDate,
  splitUpcomingAndPastAppointments,
} from '../lib/appointment-rules';
import {
  createMockAssignedTrainers,
  resetMockMemberAppointmentsStore,
} from '../mocks/member-appointments.mock';
import {
  bookMemberAppointment,
  buildMemberAppointmentsData,
  cancelMemberAppointment,
  getMemberAppointmentsPageData,
  MemberAppointmentsUnavailableError,
  rescheduleMemberAppointment,
} from '../services/member-appointments.service';

// Friday Dec 25, 2026 at 08:00 UTC -> +1d is Sat Dec 26, +2d is Sun Dec 27 (unavailable for coaching), +4d is Tue Dec 29
const REF_DATE = new Date('2026-12-25T08:00:00.000Z');

beforeEach(() => {
  resetMockMemberAppointmentsStore();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetMockMemberAppointmentsStore();
});

describe('Member Portal — Appointments rules & service', () => {
  it('enforces member & gym isolation and splits upcoming chronologically before past history', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getMemberAppointmentsPageData(
      { memberId: 'demo-user-member', gymId: 'mock-gym-a' },
      REF_DATE
    );

    expect(data.appointments.every((a) => a.memberId === 'demo-user-member')).toBe(true);
    expect(data.appointments.some((a) => a.id === 'mapt-other-member')).toBe(false);

    const { upcoming, past } = splitUpcomingAndPastAppointments(data.appointments, REF_DATE);
    expect(upcoming.length).toBeGreaterThanOrEqual(2);
    expect(past.length).toBeGreaterThanOrEqual(4);
    expect(upcoming[0].date <= upcoming[1].date).toBe(true);

    const otherGym = buildMemberAppointmentsData(
      {
        memberId: 'demo-user-member',
        memberName: 'Mekdes Member',
        gymId: 'mock-gym-b',
        gymName: 'Other Gym',
        hasActiveMembership: true,
        assignedTrainers: data.assignedTrainers,
        appointments: data.appointments,
        source: 'mock',
      },
      REF_DATE
    );
    expect(otherGym.appointments).toHaveLength(0);
  });

  it('validates booking constraints per SRS FR-APT-02/04 (membership, trainer availability, overlaps)', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const ctx = { memberId: 'demo-user-member', gymId: 'mock-gym-a', hasActiveMembership: true };

    // Sunday Dec 27 has no coaching windows configured
    const closedDay = await bookMemberAppointment(
      ctx,
      {
        trainerId: 'demo-user-trainer',
        type: 'TRAINING_SESSION',
        date: '2026-12-27',
        startTime: '09:00',
        endTime: '10:00',
        branchName: 'Bole Main Branch',
      },
      REF_DATE
    );
    expect(closedDay.ok).toBe(false);

    // Overlaps trainer busy block on Tue Dec 29 (+4 days, 11:00–12:00)
    const busyOverlap = await bookMemberAppointment(
      ctx,
      {
        trainerId: 'demo-user-trainer',
        type: 'ASSESSMENT',
        date: '2026-12-29',
        startTime: '11:00',
        endTime: '12:00',
        branchName: 'Bole Main Branch',
      },
      REF_DATE
    );
    expect(busyOverlap.ok).toBe(false);

    // Inactive membership must be blocked (FR-APT-04)
    const inactiveMembership = await bookMemberAppointment(
      { memberId: 'demo-user-member', gymId: 'mock-gym-a', hasActiveMembership: false },
      {
        trainerId: 'demo-user-trainer',
        type: 'TRAINING_SESSION',
        date: '2026-12-29',
        startTime: '09:00',
        endTime: '10:00',
        branchName: 'Bole Main Branch',
      },
      REF_DATE
    );
    expect(inactiveMembership.ok).toBe(false);

    // Valid free slot books as PENDING_CONFIRMATION
    const trainers = createMockAssignedTrainers({ referenceDate: REF_DATE });
    const data = await getMemberAppointmentsPageData(ctx, REF_DATE);
    const freeSlots = getAvailableSlotsForDate(
      trainers[0],
      '2026-12-29',
      'Bole Main Branch',
      data.appointments,
      undefined,
      REF_DATE
    );
    expect(freeSlots.some((s) => s.startTime === '09:00')).toBe(true);
    expect(freeSlots.some((s) => s.startTime === '11:00')).toBe(false);

    const booked = await bookMemberAppointment(
      ctx,
      {
        trainerId: 'demo-user-trainer',
        type: 'TRAINING_SESSION',
        date: '2026-12-29',
        startTime: '09:00',
        endTime: '10:00',
        branchName: 'Bole Main Branch',
        memberNote: 'Focus on bracing cues',
      },
      REF_DATE
    );
    expect(booked.ok).toBe(true);
    if (booked.ok) {
      expect(booked.appointment.status).toBe('PENDING_CONFIRMATION');
    }

    // Multi-hour (120 min) slots fit continuous open windows and exclude crossing busy blocks (11:00–12:00)
    const twoHourSlots = getAvailableSlotsForDate(
      trainers[0],
      '2026-12-29',
      'Bole Main Branch',
      data.appointments,
      undefined,
      REF_DATE,
      120
    );
    expect(twoHourSlots.some((s) => s.startTime === '08:00' && s.endTime === '10:00')).toBe(true);
    expect(twoHourSlots.some((s) => s.startTime === '10:00')).toBe(false);
    expect(twoHourSlots.some((s) => s.startTime === '12:00' && s.endTime === '14:00')).toBe(true);
  });

  it('supports rescheduling and cancelling with required reason before start, and blocks past records', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const ctx = { memberId: 'demo-user-member', gymId: 'mock-gym-a', hasActiveMembership: true };

    const resched = await rescheduleMemberAppointment(
      ctx,
      {
        appointmentId: 'mapt-1',
        date: '2026-12-29',
        startTime: '13:00',
        endTime: '14:00',
        branchName: 'Bole Main Branch',
      },
      REF_DATE
    );
    expect(resched.ok).toBe(true);
    if (resched.ok) {
      expect(resched.appointment.status).toBe('PENDING_CONFIRMATION');
      expect(resched.appointment.date).toBe('2026-12-29');
    }

    // Cancel requires a reason >= 3 chars (FR-APT-05)
    const missingReason = await cancelMemberAppointment(
      ctx,
      { appointmentId: 'mapt-1', reason: 'no' },
      REF_DATE
    );
    expect(missingReason.ok).toBe(false);

    const cancelled = await cancelMemberAppointment(
      ctx,
      { appointmentId: 'mapt-1', reason: 'Travel conflict' },
      REF_DATE
    );
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.appointment.status).toBe('CANCELLED');
      expect(cancelled.appointment.cancellationReason).toContain('Travel conflict');
      expect(canMemberManageAppointment(cancelled.appointment, REF_DATE).canCancel).toBe(false);
    }

    // Completed history item cannot be cancelled
    const pastCancel = await cancelMemberAppointment(
      ctx,
      { appointmentId: 'mapt-past-1', reason: 'Too late' },
      REF_DATE
    );
    expect(pastCancel.ok).toBe(false);
  });

  it('throws MemberAppointmentsUnavailableError when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberAppointmentsPageData()).rejects.toBeInstanceOf(
      MemberAppointmentsUnavailableError
    );
  });
});
