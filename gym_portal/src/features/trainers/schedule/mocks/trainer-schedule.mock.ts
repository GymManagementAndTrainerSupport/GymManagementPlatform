// ⚠️ DEVELOPMENT SAMPLE DATA — fictional appointments and weekly coaching availability for the
// demo trainer. Kept in memory on globalThis so creating/updating appointments and editing
// availability survive navigation during dev. Out-of-scope records (`apt-901`, `av-901`) are
// included on purpose to verify trainer and gym isolation.
import { addDaysIso } from '../lib/schedule-rules';
import type {
  AvailabilitySlot,
  DayOfWeek,
  ScheduledAppointment,
} from '../types/trainer-schedule.types';

type ScheduleStore = {
  appointments: ScheduledAppointment[];
  availability: AvailabilitySlot[];
  seq: number;
};

const INITIALS: Record<string, string> = {
  'mem-101': 'SB',
  'mem-102': 'DT',
  'mem-103': 'HG',
  'mem-104': 'BT',
  'mem-105': 'RA',
  'mem-106': 'NK',
  'mem-107': 'LH',
  'mem-108': 'ED',
  'mem-901': 'SO',
};

function seedAppointments(
  trainerId: string,
  gymId: string,
  todayIso: string
): ScheduledAppointment[] {
  const apt = (
    id: string,
    memberId: string,
    memberName: string,
    dayOffset: number,
    startTime: string,
    endTime: string,
    type: ScheduledAppointment['type'],
    branchName: string,
    status: ScheduledAppointment['status'],
    note?: string,
    owner = trainerId
  ): ScheduledAppointment => ({
    id,
    trainerId: owner,
    gymId,
    memberId,
    memberName,
    memberInitials: INITIALS[memberId] ?? 'M',
    date: addDaysIso(todayIso, dayOffset),
    startTime,
    endTime,
    type,
    branchName,
    status,
    note,
  });

  return [
    // Today's appointments (consistent with trainer-dashboard.mock.ts IDs & details)
    apt(
      'apt-201',
      'mem-106',
      'Natnael Kebede',
      0,
      '07:30',
      '08:30',
      'TRAINING_SESSION',
      'Bole Main Branch',
      'COMPLETED',
      'Week 4 squat & overhead press progression check.'
    ),
    apt(
      'apt-205',
      'mem-104',
      'Biniyam Tadesse',
      0,
      '09:00',
      '10:00',
      'TRAINING_SESSION',
      'Bole Main Branch',
      'NO_SHOW'
    ),
    apt(
      'apt-202',
      'mem-101',
      'Selamawit Bekele',
      0,
      '10:30',
      '11:15',
      'ASSESSMENT',
      'Bole Main Branch',
      'CONFIRMED',
      'Monthly body composition and mobility assessment.'
    ),
    apt(
      'apt-203',
      'mem-102',
      'Dawit Tesfaye',
      0,
      '14:00',
      '15:00',
      'TRAINING_SESSION',
      'Bole Main Branch',
      'CONFIRMED'
    ),
    apt(
      'apt-204',
      'mem-108',
      'Ermias Desta',
      0,
      '16:30',
      '17:00',
      'CONSULTATION',
      'Kazanchis Branch',
      'PENDING_CONFIRMATION',
      'Review travel week schedule adjustments.'
    ),

    // Additional sessions across the week
    apt(
      'apt-206',
      'mem-107',
      'Liya Hailu',
      1,
      '09:00',
      '10:00',
      'TRAINING_SESSION',
      'Kazanchis Branch',
      'CONFIRMED',
      'Intervals and low-impact circuit.'
    ),
    apt(
      'apt-207',
      'mem-103',
      'Hanna Girma',
      1,
      '15:00',
      '15:45',
      'CONSULTATION',
      'Kazanchis Branch',
      'PENDING_CONFIRMATION',
      'Reconnect on endurance conditioning schedule.'
    ),
    apt(
      'apt-208',
      'mem-105',
      'Ruth Alemayehu',
      2,
      '10:00',
      '11:00',
      'ASSESSMENT',
      'Kazanchis Branch',
      'CONFIRMED',
      'Core stability & posture follow-up.'
    ),
    apt(
      'apt-209',
      'mem-101',
      'Selamawit Bekele',
      -1,
      '08:00',
      '09:00',
      'TRAINING_SESSION',
      'Bole Main Branch',
      'COMPLETED'
    ),
    apt(
      'apt-210',
      'mem-102',
      'Dawit Tesfaye',
      -2,
      '16:00',
      '17:00',
      'TRAINING_SESSION',
      'Bole Main Branch',
      'CANCELLED',
      'Member rescheduled to Thursday.'
    ),

    // Other trainer's appointment: excluded by service
    apt(
      'apt-901',
      'mem-901',
      'Sample Other Trainer Client',
      0,
      '12:00',
      '13:00',
      'TRAINING_SESSION',
      'Bole Main Branch',
      'CONFIRMED',
      undefined,
      'demo-user-other-trainer'
    ),
  ];
}

function seedAvailability(trainerId: string, gymId: string): AvailabilitySlot[] {
  const slot = (
    id: string,
    dayOfWeek: DayOfWeek,
    startTime: string,
    endTime: string,
    branchName: string,
    isAvailable: boolean,
    label?: string,
    owner = trainerId
  ): AvailabilitySlot => ({
    id,
    trainerId: owner,
    gymId,
    dayOfWeek,
    startTime,
    endTime,
    branchName,
    isAvailable,
    label,
  });

  return [
    // Mon–Sat coaching windows + blocked unavailable periods
    slot('av-101', 1, '07:00', '12:00', 'Bole Main Branch', true, 'Morning Coaching'),
    slot('av-102', 1, '14:00', '18:00', 'Bole Main Branch', true, 'Afternoon Coaching'),
    slot('av-103', 2, '08:00', '12:30', 'Kazanchis Branch', true, 'Morning Coaching'),
    slot('av-104', 2, '14:00', '18:00', 'Kazanchis Branch', true, 'Afternoon Coaching'),
    slot('av-105', 3, '07:00', '12:00', 'Bole Main Branch', true, 'Morning Coaching'),
    slot('av-106', 3, '12:00', '13:30', 'Bole Main Branch', false, 'Staff Programming Block'),
    slot('av-107', 3, '13:30', '18:00', 'Bole Main Branch', true, 'Afternoon Coaching'),
    slot('av-108', 4, '07:00', '12:00', 'Bole Main Branch', true, 'Morning Coaching'),
    slot('av-109', 4, '13:30', '18:00', 'Kazanchis Branch', true, 'Afternoon Coaching'),
    slot('av-110', 5, '08:00', '13:00', 'Bole Main Branch', true, 'Morning Coaching'),
    slot('av-111', 5, '13:00', '14:30', 'Bole Main Branch', false, 'Unavailable · Admin & Notes'),
    slot('av-112', 5, '14:30', '17:30', 'Kazanchis Branch', true, 'Afternoon Coaching'),
    slot('av-113', 6, '08:00', '13:00', 'Bole Main Branch', true, 'Weekend Assessments'),
    slot('av-114', 0, '00:00', '23:59', 'Bole Main Branch', false, 'Day Off (Rest Day)'),

    // Out-of-scope trainer availability
    slot(
      'av-901',
      1,
      '09:00',
      '12:00',
      'Bole Main Branch',
      true,
      undefined,
      'demo-user-other-trainer'
    ),
  ];
}

export function mockScheduleStore(
  trainerId: string,
  gymId: string,
  todayIso: string
): ScheduleStore {
  const all = ((
    globalThis as { __mockTrainerSchedule?: Map<string, ScheduleStore> }
  ).__mockTrainerSchedule ??= new Map());
  const key = `${trainerId}:${gymId}`;
  let store = all.get(key);
  if (!store) {
    store = {
      appointments: seedAppointments(trainerId, gymId, todayIso),
      availability: seedAvailability(trainerId, gymId),
      seq: 300,
    };
    all.set(key, store);
  }
  return store;
}
