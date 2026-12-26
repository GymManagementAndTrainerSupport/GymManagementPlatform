// ⚠️ DEVELOPMENT MOCK DATA — coherent with member-dashboard.mock.ts (`mapt-1`, `mapt-2`,
// `Yonas Trainer`) and demo-accounts.ts portrait URL. Persisted in memory per running server
// process so booking, rescheduling, and cancelling appointments survive client interactions.
import { addDaysIso } from '@/shared/utils/calendar-week';
import type {
  AssignedTrainerOption,
  MemberAppointmentRecord,
} from '../types/member-appointments.types';

const YONAS_AVATAR =
  'https://tse2.mm.bing.net/th/id/OIP.taxTb77SkUdS_z5P71BaKgHaHL?r=0&rs=1&pid=ImgDetMain&o=7&rm=3';

const appointmentStore = new Map<string, MemberAppointmentRecord[]>();

export function createMockAssignedTrainers(
  options: { referenceDate?: Date } = {}
): AssignedTrainerOption[] {
  const now = options.referenceDate ?? new Date();
  const todayIso = now.toISOString().slice(0, 10);

  return [
    {
      id: 'demo-user-trainer',
      fullName: 'Yonas Trainer',
      initials: 'YT',
      avatarUrl: YONAS_AVATAR,
      specialty: 'Strength & Lower-Body Conditioning',
      branchNames: ['Bole Main Branch', 'Kazanchis Branch'],
      // Open coaching windows Mon–Sat across branches (Sunday closed for coaching demo)
      availabilityWindows: [
        { dayOfWeek: 1, branchName: 'Bole Main Branch', startTime: '07:00', endTime: '13:00' },
        { dayOfWeek: 1, branchName: 'Bole Main Branch', startTime: '15:00', endTime: '19:00' },
        { dayOfWeek: 2, branchName: 'Bole Main Branch', startTime: '08:00', endTime: '16:00' },
        { dayOfWeek: 3, branchName: 'Kazanchis Branch', startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 4, branchName: 'Bole Main Branch', startTime: '08:00', endTime: '17:00' },
        { dayOfWeek: 5, branchName: 'Bole Main Branch', startTime: '07:30', endTime: '16:30' },
        { dayOfWeek: 6, branchName: 'Bole Main Branch', startTime: '08:00', endTime: '14:00' },
        { dayOfWeek: 6, branchName: 'Kazanchis Branch', startTime: '14:30', endTime: '18:00' },
      ],
      // Simulated other-member bookings on the trainer's calendar to test overlap rejection
      busySlots: [
        {
          date: addDaysIso(todayIso, 2),
          startTime: '10:00',
          endTime: '11:00',
          label: 'Existing trainer coaching block',
        },
        {
          date: addDaysIso(todayIso, 4),
          startTime: '11:00',
          endTime: '12:00',
          label: 'Existing trainer coaching block',
        },
      ],
    },
    {
      id: 'trainer-hanna-coach',
      fullName: 'Hanna Coach',
      initials: 'HC',
      avatarUrl: null,
      specialty: 'Mobility, Core & Recovery',
      branchNames: ['Bole Main Branch'],
      availabilityWindows: [
        { dayOfWeek: 1, branchName: 'Bole Main Branch', startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 3, branchName: 'Bole Main Branch', startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 5, branchName: 'Bole Main Branch', startTime: '09:00', endTime: '15:00' },
      ],
      busySlots: [],
    },
  ];
}

function seedMemberAppointments(
  memberId: string,
  gymId: string,
  referenceDate: Date
): MemberAppointmentRecord[] {
  const todayIso = referenceDate.toISOString().slice(0, 10);

  const row = (
    overrides: Partial<MemberAppointmentRecord> &
      Pick<
        MemberAppointmentRecord,
        'id' | 'title' | 'type' | 'date' | 'startTime' | 'endTime' | 'branchName' | 'status'
      >
  ): MemberAppointmentRecord => ({
    memberId,
    gymId,
    trainerId: 'demo-user-trainer',
    trainerName: 'Yonas Trainer',
    trainerInitials: 'YT',
    trainerAvatarUrl: YONAS_AVATAR,
    locationDetail:
      overrides.branchName === 'Kazanchis Branch'
        ? 'Studio Floor 2'
        : 'Strength & Coaching Zone B',
    trainerInstructions: null,
    memberNote: null,
    cancellationReason: null,
    createdAt: `${addDaysIso(todayIso, -5)}T10:00:00.000Z`,
    ...overrides,
  });

  return [
    // Upcoming Confirmed (coincides with member-dashboard.mock.ts mapt-1)
    row({
      id: 'mapt-1',
      title: 'Lower-Body Progression Check',
      type: 'TRAINING_SESSION',
      date: addDaysIso(todayIso, 1),
      startTime: '09:00',
      endTime: '10:00',
      branchName: 'Bole Main Branch',
      locationDetail: 'Strength Zone B · Rack 2',
      status: 'CONFIRMED',
      trainerInstructions:
        'Wear flat lifting shoes. We will review goblet squat bracing and barbell hip thrust tempo before progressing load.',
      memberNote: 'Left knee feels solid after last Friday session.',
    }),
    // Pending Confirmation Request
    row({
      id: 'mapt-3',
      trainerId: 'trainer-hanna-coach',
      trainerName: 'Hanna Coach',
      trainerInitials: 'HC',
      trainerAvatarUrl: null,
      title: 'Mobility & Core Follow-up',
      type: 'CONSULTATION',
      date: addDaysIso(todayIso, 3),
      startTime: '15:00',
      endTime: '15:45',
      branchName: 'Bole Main Branch',
      locationDetail: 'Mobility & Stretching Studio',
      status: 'PENDING_CONFIRMATION',
      trainerInstructions: null,
      memberNote: 'Requesting hip flexor release guidance between strength days.',
    }),
    // Upcoming Confirmed Assessment (coincides with member-dashboard.mock.ts mapt-2)
    row({
      id: 'mapt-2',
      title: 'Monthly Body Composition Review',
      type: 'ASSESSMENT',
      date: addDaysIso(todayIso, 5),
      startTime: '14:30',
      endTime: '15:00',
      branchName: 'Bole Main Branch',
      locationDetail: 'Assessment Office 1',
      status: 'CONFIRMED',
      trainerInstructions:
        'Avoid heavy meals 2 hours prior so skinfold and circumference comparisons remain consistent.',
    }),
    // Past history records (FR-APT-06/07)
    row({
      id: 'mapt-past-1',
      title: 'Lower-Body Technique Baseline',
      type: 'TRAINING_SESSION',
      date: addDaysIso(todayIso, -6),
      startTime: '09:00',
      endTime: '10:00',
      branchName: 'Bole Main Branch',
      status: 'COMPLETED',
      trainerInstructions: 'Completed baseline squat progression and tempo cues.',
    }),
    row({
      id: 'mapt-past-2',
      title: 'Posterior Chain Check-in',
      type: 'TRAINING_SESSION',
      date: addDaysIso(todayIso, -11),
      startTime: '17:30',
      endTime: '18:30',
      branchName: 'Bole Main Branch',
      status: 'CANCELLED',
      cancellationReason: 'Cancelled by member: work travel schedule change.',
    }),
    row({
      id: 'mapt-past-3',
      title: 'Mid-Cycle Program Review',
      type: 'CONSULTATION',
      date: addDaysIso(todayIso, -18),
      startTime: '11:00',
      endTime: '11:45',
      branchName: 'Kazanchis Branch',
      status: 'DECLINED',
      cancellationReason: 'Trainer unavailable at Kazanchis during morning workshop.',
    }),
    row({
      id: 'mapt-past-4',
      title: 'Conditioning Assessment',
      type: 'ASSESSMENT',
      date: addDaysIso(todayIso, -24),
      startTime: '08:30',
      endTime: '09:15',
      branchName: 'Bole Main Branch',
      status: 'NO_SHOW',
    }),
    // Out-of-scope record to verify strict member & gym isolation
    row({
      id: 'mapt-other-member',
      memberId: 'other-member-901',
      title: 'Should remain isolated',
      type: 'TRAINING_SESSION',
      date: addDaysIso(todayIso, 1),
      startTime: '12:00',
      endTime: '13:00',
      branchName: 'Bole Main Branch',
      status: 'CONFIRMED',
    }),
  ];
}

export function getMockAppointmentsForMember(options: {
  memberId?: string;
  gymId?: string;
  referenceDate?: Date;
} = {}): MemberAppointmentRecord[] {
  const memberId = options.memberId ?? 'demo-user-member';
  const gymId = options.gymId ?? 'mock-gym-a';
  const key = `${memberId}:${gymId}`;

  let store = appointmentStore.get(key);
  if (!store) {
    store = seedMemberAppointments(memberId, gymId, options.referenceDate ?? new Date());
    appointmentStore.set(key, store);
  }
  return store;
}

export function upsertMockMemberAppointment(
  memberId: string,
  gymId: string,
  record: MemberAppointmentRecord
): void {
  const key = `${memberId}:${gymId}`;
  const current = appointmentStore.get(key) ?? [];
  const exists = current.some((item) => item.id === record.id);
  const next = exists
    ? current.map((item) => (item.id === record.id ? record : item))
    : [record, ...current];
  appointmentStore.set(key, next);
}

export function resetMockMemberAppointmentsStore(): void {
  appointmentStore.clear();
}
