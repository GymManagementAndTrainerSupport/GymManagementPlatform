import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { validateBodyMeasurementInput } from '@/shared/utils/measurement-validation';
import { createMockAttendanceRecords } from '../mocks/member-attendance.mock';
import {
  appendMockMemberMeasurement,
  getMockMeasurementsForMember,
} from '../mocks/member-measurements.mock';
import { createMockProgressWorkoutLogs } from '../mocks/member-progress-logs.mock';
import type {
  MemberAttendanceRecord,
  MemberBodyMeasurementRecord,
  MemberProgressPageData,
  MemberProgressWorkoutLog,
  ProgressTimeRange,
  RecordMeasurementInput,
  RecordMeasurementResult,
} from '../types/member-progress.types';

// Member Progress data-access layer.
//
// TODO(api): gym_services does not yet expose Member Progress endpoints or OpenAPI contracts.
// Replace mock retrieval and recording below with authenticated calls once Module 10 & Attendance are built:
//   - GET  /measurements/me        (FR-PRG-01/02/05: member's own body measurements)
//   - POST /measurements/me        (FR-PRG-01/02: member self-recorded body measurements)
//   - GET  /workout-logs/me        (FR-PRG-03/05/10: member's own completed workout logs)
//   - GET  /attendance/me          (FR-ATT: member check-in history)
//   - GET  /workout-plans/me/active (active plan title context)

export class MemberProgressUnavailableError extends Error {
  constructor(message = 'Your progress records could not be loaded right now.') {
    super(message);
    this.name = 'MemberProgressUnavailableError';
  }
}

export function buildMemberProgressPageData(
  input: {
    memberId: string;
    memberName: string;
    gymId: string;
    gymName: string;
    activePlanTitle: string | null;
    initialRange: ProgressTimeRange;
    measurements: MemberBodyMeasurementRecord[];
    workoutLogs: MemberProgressWorkoutLog[];
    attendance: MemberAttendanceRecord[];
    source: 'mock' | 'api';
  },
  referenceDate: Date = new Date()
): MemberProgressPageData {
  // Enforce strict member & active-gym isolation regardless of underlying record pool.
  const measurements = input.measurements
    .filter((m) => m.memberId === input.memberId && m.gymId === input.gymId)
    .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));

  const workoutLogs = input.workoutLogs
    .filter((l) => l.memberId === input.memberId && l.gymId === input.gymId)
    .sort((a, b) => Date.parse(b.loggedAt) - Date.parse(a.loggedAt));

  const attendance = input.attendance
    .filter((a) => a.memberId === input.memberId && a.gymId === input.gymId)
    .sort((a, b) => Date.parse(b.checkInAt) - Date.parse(a.checkInAt));

  return {
    generatedAt: referenceDate.toISOString(),
    memberId: input.memberId,
    memberName: input.memberName,
    gymId: input.gymId,
    gymName: input.gymName,
    activePlanTitle: input.activePlanTitle,
    initialRange: input.initialRange,
    measurements,
    workoutLogs,
    attendance,
    source: input.source,
  };
}

export async function getMemberProgressPageData(
  context?: {
    memberId?: string;
    memberName?: string;
    gymId?: string;
    gymName?: string;
    range?: ProgressTimeRange;
  },
  referenceDate: Date = new Date()
): Promise<MemberProgressPageData> {
  if (!isMockDataEnabled()) {
    throw new MemberProgressUnavailableError(
      'My Progress service is not connected to a live backend API yet.'
    );
  }

  const memberId = context?.memberId ?? 'demo-user-member';
  const memberName = context?.memberName ?? 'Mekdes Member';
  const gymId = context?.gymId ?? 'mock-gym-a';
  const gymName = context?.gymName ?? 'Sample Gym A';

  const measurements = getMockMeasurementsForMember({
    memberId,
    memberName,
    gymId,
    referenceDate,
  });
  const workoutLogs = createMockProgressWorkoutLogs({
    memberId,
    gymId,
    referenceDate,
  });
  const attendance = createMockAttendanceRecords({
    memberId,
    gymId,
    referenceDate,
  });

  return buildMemberProgressPageData(
    {
      memberId,
      memberName,
      gymId,
      gymName,
      activePlanTitle: 'Lower & Core Strength 4-Day',
      initialRange: context?.range ?? '30d',
      measurements,
      workoutLogs,
      attendance,
      source: 'mock',
    },
    referenceDate
  );
}

/**
 * Validates and persists a member's self-recorded body measurement (SRS FR-PRG-01/02)
 * in the development mock store.
 */
export async function recordMemberMeasurement(
  context: {
    memberId: string;
    memberName: string;
    gymId: string;
  },
  input: RecordMeasurementInput,
  referenceDate: Date = new Date()
): Promise<RecordMeasurementResult> {
  if (!isMockDataEnabled()) {
    return {
      ok: false,
      message: 'Measurement recording service is not connected to a live backend API yet.',
    };
  }

  const validation = validateBodyMeasurementInput(input, referenceDate);
  if (!validation.ok) {
    return { ok: false, message: validation.message };
  }

  // Seed initial store if this member hasn't queried yet in this process
  getMockMeasurementsForMember({
    memberId: context.memberId,
    memberName: context.memberName,
    gymId: context.gymId,
    referenceDate,
  });

  const record: MemberBodyMeasurementRecord = {
    id: `mmeas-self-${Date.now()}`,
    memberId: context.memberId,
    gymId: context.gymId,
    recordedAt: validation.recordedAtIso,
    recordedByRole: 'MEMBER',
    recordedByName: context.memberName,
    ...validation.fields,
    notes: validation.notes,
  };

  appendMockMemberMeasurement(context.memberId, context.gymId, record);

  return { ok: true, record };
}
