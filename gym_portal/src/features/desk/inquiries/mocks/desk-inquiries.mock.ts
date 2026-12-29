// ⚠️ DEVELOPMENT MOCK DATA — strictly for local development and demonstration while
// backend Receptionist Inquiries & Follow-up endpoints are not yet implemented in gym_services.
// Kept in memory on globalThis so updates, notes, follow-ups, and conversions survive navigation
// during dev. Never imported directly by UI components; consumed only via desk-inquiries.service.ts.
import { addDaysIso } from '@/shared/utils/calendar-week';
import type { DeskInquiryRecord } from '../types/desk-inquiries.types';

type GymInquiriesStore = {
  gymId: string;
  gymName: string;
  inquiries: DeskInquiryRecord[];
  seq: number;
};

const gymStores: Map<string, GymInquiriesStore> = ((
  globalThis as { __mockDeskInquiriesStores?: Map<string, GymInquiriesStore> }
).__mockDeskInquiriesStores ??= new Map());

function seedInquiries(args: {
  gymId: string;
  receptionistName: string;
  todayIso: string;
  referenceDate: Date;
}): DeskInquiryRecord[] {
  const nowIso = args.referenceDate.toISOString();

  if (args.gymId === 'mock-gym-b') {
    return [
      {
        id: 'inq-b-101',
        gymId: 'mock-gym-b',
        branchId: 'branch-b-piassa',
        branchName: 'Piassa Branch',
        fullName: 'Kidist Tilahun',
        phone: '0911456123',
        email: 'kidist.t@example.com',
        source: 'WEBSITE',
        inquiryType: 'MEMBERSHIP',
        subject: 'Monthly membership hours and locker info',
        message: 'Looking to join Piassa Branch next week. Do lockers come with the monthly plan?',
        interestedPlanId: 'plan-b-piassa-monthly',
        interestedPlanName: 'Piassa Monthly',
        status: 'NEW',
        inquiryDate: args.todayIso,
        convertedMemberId: null,
        convertedMemberCode: null,
        convertedAt: null,
        notes: [],
        followUps: [
          {
            id: 'fu-b-1',
            dueDate: addDaysIso(args.todayIso, 1),
            dueTime: '10:30',
            note: 'Call to confirm tour time at Piassa desk.',
            status: 'PENDING',
            createdBy: args.receptionistName,
            createdAt: nowIso,
            completedAt: null,
          },
        ],
        updatedAt: nowIso,
      },
    ];
  }

  return [
    {
      id: 'inq-a-101',
      gymId: 'mock-gym-a',
      branchId: 'branch-a-bole',
      branchName: 'Bole Main Branch',
      fullName: 'Mahlet Girma',
      phone: '0912445588',
      email: 'mahlet.girma@example.com',
      source: 'WEBSITE',
      inquiryType: 'MEMBERSHIP',
      subject: 'All-Branch Monthly plan & evening hours',
      message:
        'Interested in joining the All-Branch Monthly plan starting this week. Would like to check evening peak hours.',
      interestedPlanId: 'plan-a-all-monthly',
      interestedPlanName: 'All-Branch Monthly',
      status: 'INTERESTED',
      inquiryDate: addDaysIso(args.todayIso, -3),
      convertedMemberId: null,
      convertedMemberCode: null,
      convertedAt: null,
      notes: [
        {
          id: 'note-a-1',
          body: 'Spoke briefly by phone; asked about All-Branch coverage between Bole and Kazanchis.',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -2) + 'T11:20:00.000Z',
          kind: 'note',
        },
      ],
      followUps: [
        {
          id: 'fu-a-1',
          dueDate: addDaysIso(args.todayIso, -1),
          dueTime: '14:00',
          note: 'Confirm preferred sign-up date and invite for gym floor walkthrough.',
          status: 'PENDING',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -2) + 'T11:25:00.000Z',
          completedAt: null,
        },
      ],
      updatedAt: nowIso,
    },
    {
      id: 'inq-a-102',
      gymId: 'mock-gym-a',
      branchId: 'branch-a-kazanchis',
      branchName: 'Kazanchis Branch',
      fullName: 'Temesgen Alemu',
      phone: '0913776655',
      email: null,
      source: 'PHONE',
      inquiryType: 'PERSONAL_TRAINING',
      subject: 'Strength coaching & Kazanchis plan',
      message: 'Called asking about coach availability in the morning at Kazanchis Branch.',
      interestedPlanId: 'plan-a-kazanchis-monthly',
      interestedPlanName: 'Kazanchis Monthly',
      status: 'NEW',
      inquiryDate: args.todayIso,
      convertedMemberId: null,
      convertedMemberCode: null,
      convertedAt: null,
      notes: [],
      followUps: [
        {
          id: 'fu-a-2',
          dueDate: addDaysIso(args.todayIso, 1),
          dueTime: '10:00',
          note: 'Share Kazanchis morning trainer schedule and trial tour options.',
          status: 'PENDING',
          createdBy: args.receptionistName,
          createdAt: nowIso,
          completedAt: null,
        },
      ],
      updatedAt: nowIso,
    },
    {
      id: 'inq-a-103',
      gymId: 'mock-gym-a',
      branchId: 'branch-a-bole',
      branchName: 'Bole Main Branch',
      fullName: 'Eleni Tadesse',
      phone: '0911889900',
      email: 'eleni.t@example.com',
      source: 'WALK_IN',
      inquiryType: 'FACILITIES_TOUR',
      subject: 'Cardio zone & locker tour follow-up',
      message:
        'Visited Bole Main Branch during lunch break and asked for pricing breakdown for annual plans.',
      interestedPlanId: 'plan-a-all-yearly',
      interestedPlanName: 'All-Branch Yearly',
      status: 'CONTACTED',
      inquiryDate: addDaysIso(args.todayIso, -5),
      convertedMemberId: null,
      convertedMemberCode: null,
      convertedAt: null,
      notes: [
        {
          id: 'note-a-3',
          body: 'Sent yearly plan fee comparison and discount details via SMS.',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -4) + 'T15:10:00.000Z',
          kind: 'note',
        },
      ],
      followUps: [
        {
          id: 'fu-a-3a',
          dueDate: addDaysIso(args.todayIso, -4),
          dueTime: '15:00',
          note: 'Send annual plan pricing sheet.',
          status: 'COMPLETED',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -5) + 'T13:00:00.000Z',
          completedAt: addDaysIso(args.todayIso, -4) + 'T15:10:00.000Z',
        },
        {
          id: 'fu-a-3b',
          dueDate: addDaysIso(args.todayIso, -2),
          dueTime: '16:30',
          note: 'Follow up on decision between Monthly and Yearly plan.',
          status: 'PENDING',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -4) + 'T15:12:00.000Z',
          completedAt: null,
        },
      ],
      updatedAt: nowIso,
    },
    {
      id: 'inq-a-104',
      gymId: 'mock-gym-a',
      branchId: 'branch-a-bole',
      branchName: 'Bole Main Branch',
      fullName: 'Yonas Fekadu',
      phone: '0920112233',
      email: 'yonas.f@example.com',
      source: 'WEBSITE',
      inquiryType: 'CORPORATE',
      subject: 'Office team membership for 5 staff',
      message: 'Asking whether All-Branch Monthly supports 5 colleagues joining together.',
      interestedPlanId: 'plan-a-all-monthly',
      interestedPlanName: 'All-Branch Monthly',
      status: 'NEW',
      inquiryDate: addDaysIso(args.todayIso, -1),
      convertedMemberId: null,
      convertedMemberCode: null,
      convertedAt: null,
      notes: [],
      followUps: [],
      updatedAt: nowIso,
    },
    {
      id: 'inq-a-105',
      gymId: 'mock-gym-a',
      branchId: 'branch-a-bole',
      branchName: 'Bole Main Branch',
      fullName: 'Rahel Mulugeta',
      phone: '0911778899',
      email: 'rahel.m@example.com',
      source: 'WEBSITE',
      inquiryType: 'MEMBERSHIP',
      subject: 'Bole Branch morning access inquiry',
      message: 'Asked about 06:00 AM opening hours and Bole Branch monthly membership.',
      interestedPlanId: 'plan-a-bole-monthly',
      interestedPlanName: 'Bole Branch Monthly',
      status: 'CONVERTED',
      inquiryDate: addDaysIso(args.todayIso, -16),
      convertedMemberId: 'desk-mem-9',
      convertedMemberCode: 'SGA-8044',
      convertedAt: addDaysIso(args.todayIso, -14) + 'T09:15:00.000Z',
      notes: [
        {
          id: 'note-a-5a',
          body: 'Confirmed 06:00 AM opening hours and showed weight room.',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -15) + 'T10:00:00.000Z',
          kind: 'note',
        },
        {
          id: 'note-a-5b',
          body: 'Converted to registered member Rahel Mulugeta (SGA-8044).',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -14) + 'T09:15:00.000Z',
          kind: 'conversion',
        },
      ],
      followUps: [
        {
          id: 'fu-a-5',
          dueDate: addDaysIso(args.todayIso, -15),
          dueTime: '10:00',
          note: 'Invite for morning walkthrough before registration.',
          status: 'COMPLETED',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -16) + 'T14:00:00.000Z',
          completedAt: addDaysIso(args.todayIso, -15) + 'T10:00:00.000Z',
        },
      ],
      updatedAt: addDaysIso(args.todayIso, -14) + 'T09:15:00.000Z',
    },
    {
      id: 'inq-a-106',
      gymId: 'mock-gym-a',
      branchId: 'branch-a-kazanchis',
      branchName: 'Kazanchis Branch',
      fullName: 'Daniel Workneh',
      phone: '0933221144',
      email: 'daniel.w@example.com',
      source: 'PHONE',
      inquiryType: 'GENERAL',
      subject: 'Swimming pool inquiry',
      message: 'Asked if Kazanchis Branch includes an indoor swimming pool.',
      interestedPlanId: null,
      interestedPlanName: null,
      status: 'CLOSED',
      inquiryDate: addDaysIso(args.todayIso, -6),
      convertedMemberId: null,
      convertedMemberCode: null,
      convertedAt: null,
      notes: [
        {
          id: 'note-a-6',
          body: 'Clarified Kazanchis focuses on strength, conditioning, and group classes without a pool. Marked closed.',
          createdBy: args.receptionistName,
          createdAt: addDaysIso(args.todayIso, -5) + 'T12:45:00.000Z',
          kind: 'status',
        },
      ],
      followUps: [],
      updatedAt: addDaysIso(args.todayIso, -5) + 'T12:45:00.000Z',
    },
  ];
}

export function getOrSeedGymInquiriesStore(args: {
  gymId: string;
  gymName: string;
  receptionistName: string;
  referenceDate?: Date;
}): GymInquiriesStore {
  const existing = gymStores.get(args.gymId);
  if (existing) return existing;

  const ref = args.referenceDate ?? new Date();
  const todayIso = ref.toISOString().slice(0, 10);
  const store: GymInquiriesStore = {
    gymId: args.gymId,
    gymName: args.gymName,
    inquiries: seedInquiries({
      gymId: args.gymId,
      receptionistName: args.receptionistName,
      todayIso,
      referenceDate: ref,
    }),
    seq: 500,
  };
  gymStores.set(args.gymId, store);
  return store;
}

export function resetMockDeskInquiriesForTest(): void {
  gymStores.clear();
}
