import type {
  DeskInquiriesFilter,
  DeskInquiriesQuery,
  DeskInquiryFollowUp,
  DeskInquiryRecord,
  DeskInquirySource,
  DeskInquiryStatus,
  DeskInquiryType,
} from '../types/desk-inquiries.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const DESK_INQUIRIES_PAGE_SIZE = 10;

export const DEFAULT_DESK_INQUIRIES_QUERY: DeskInquiriesQuery = {
  search: '',
  status: 'all',
  followUpsDueOnly: false,
  page: 1,
};

export const DESK_INQUIRY_STATUS_TABS: ReadonlyArray<{
  value: DeskInquiriesFilter;
  label: string;
}> = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'INTERESTED', label: 'Interested' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'all', label: 'All' },
];

export const DESK_INQUIRY_STATUS_META: Record<
  DeskInquiryStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  NEW: {
    label: 'New',
    dotClass: 'bg-sky-400',
    textClass: 'text-white/95',
  },
  CONTACTED: {
    label: 'Contacted',
    dotClass: 'bg-amber-300',
    textClass: 'text-white/90',
  },
  INTERESTED: {
    label: 'Interested',
    dotClass: 'bg-brand-400',
    textClass: 'text-brand-200',
  },
  CONVERTED: {
    label: 'Converted',
    dotClass: 'bg-brand-400',
    textClass: 'text-white/85',
  },
  CLOSED: {
    label: 'Closed',
    dotClass: 'bg-white/35',
    textClass: 'text-white/55',
  },
};

export const MANUAL_INQUIRY_STATUSES: ReadonlyArray<Exclude<DeskInquiryStatus, 'CONVERTED'>> = [
  'NEW',
  'CONTACTED',
  'INTERESTED',
  'CLOSED',
];

export const DESK_INQUIRY_TYPE_LABELS: Record<DeskInquiryType, string> = {
  MEMBERSHIP: 'Membership Inquiry',
  PERSONAL_TRAINING: 'Personal Training',
  FACILITIES_TOUR: 'Gym Tour',
  CORPORATE: 'Corporate Plan',
  GENERAL: 'General Question',
};

export const DESK_INQUIRY_SOURCE_LABELS: Record<DeskInquirySource, string> = {
  WEBSITE: 'Website',
  WALK_IN: 'Walk-in',
  PHONE: 'Phone',
};

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isValidTimeHHmm(value: string): boolean {
  return TIME_RE.test(value.trim());
}

export function isFollowUpOverdue(
  followUp: Pick<DeskInquiryFollowUp, 'status' | 'dueDate' | 'dueTime'>,
  todayDate: string,
  currentTimeHHmm = '00:00'
): boolean {
  if (followUp.status !== 'PENDING') return false;
  if (followUp.dueDate < todayDate) return true;
  if (followUp.dueDate === todayDate) {
    return followUp.dueTime < currentTimeHHmm;
  }
  return false;
}

export function getSortedPendingFollowUps(inquiry: DeskInquiryRecord): DeskInquiryFollowUp[] {
  return inquiry.followUps
    .filter((f) => f.status === 'PENDING')
    .sort((a, b) => `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`));
}

export function getNextFollowUpSummary(
  inquiry: DeskInquiryRecord,
  todayDate: string,
  currentTimeHHmm = '00:00'
): {
  followUp: DeskInquiryFollowUp;
  isOverdue: boolean;
  pendingCount: number;
  overdueCount: number;
} | null {
  const pending = getSortedPendingFollowUps(inquiry);
  if (pending.length === 0) return null;
  const overdueCount = pending.filter((f) =>
    isFollowUpOverdue(f, todayDate, currentTimeHHmm)
  ).length;
  return {
    followUp: pending[0],
    isOverdue: isFollowUpOverdue(pending[0], todayDate, currentTimeHHmm),
    pendingCount: pending.length,
    overdueCount,
  };
}

export function matchesDeskInquirySearch(inquiry: DeskInquiryRecord, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const typeLabel = DESK_INQUIRY_TYPE_LABELS[inquiry.inquiryType].toLowerCase();
  return (
    inquiry.fullName.toLowerCase().includes(q) ||
    inquiry.phone.toLowerCase().includes(q) ||
    (inquiry.email?.toLowerCase().includes(q) ?? false) ||
    inquiry.subject.toLowerCase().includes(q) ||
    inquiry.message.toLowerCase().includes(q) ||
    (inquiry.interestedPlanName?.toLowerCase().includes(q) ?? false) ||
    inquiry.branchName.toLowerCase().includes(q) ||
    (inquiry.convertedMemberCode?.toLowerCase().includes(q) ?? false) ||
    typeLabel.includes(q)
  );
}

export function applyDeskInquiriesQuery(
  inquiries: DeskInquiryRecord[],
  query: DeskInquiriesQuery,
  todayDate: string,
  currentTimeHHmm = '00:00'
): DeskInquiryRecord[] {
  const filtered = inquiries.filter((inq) => {
    if (query.status !== 'all' && inq.status !== query.status) return false;
    if (query.followUpsDueOnly && getSortedPendingFollowUps(inq).length === 0) return false;
    return matchesDeskInquirySearch(inq, query.search);
  });

  return [...filtered].sort((a, b) => {
    if (query.followUpsDueOnly) {
      const nextA = getNextFollowUpSummary(a, todayDate, currentTimeHHmm);
      const nextB = getNextFollowUpSummary(b, todayDate, currentTimeHHmm);
      if (nextA && nextB) {
        if (nextA.isOverdue !== nextB.isOverdue) return nextA.isOverdue ? -1 : 1;
        return `${nextA.followUp.dueDate}T${nextA.followUp.dueTime}`.localeCompare(
          `${nextB.followUp.dueDate}T${nextB.followUp.dueTime}`
        );
      }
    }
    return b.inquiryDate.localeCompare(a.inquiryDate);
  });
}

export function countDeskInquiries(
  inquiries: DeskInquiryRecord[],
  todayDate: string,
  currentTimeHHmm = '00:00'
): {
  statusCounts: Record<DeskInquiriesFilter, number>;
  followUpsDue: number;
  overdueFollowUps: number;
} {
  const statusCounts: Record<DeskInquiriesFilter, number> = {
    all: inquiries.length,
    NEW: 0,
    CONTACTED: 0,
    INTERESTED: 0,
    CONVERTED: 0,
    CLOSED: 0,
  };
  let followUpsDue = 0;
  let overdueFollowUps = 0;

  for (const inq of inquiries) {
    statusCounts[inq.status] += 1;
    const summary = getNextFollowUpSummary(inq, todayDate, currentTimeHHmm);
    if (summary) {
      followUpsDue += 1;
      if (summary.isOverdue) overdueFollowUps += 1;
    }
  }

  return { statusCounts, followUpsDue, overdueFollowUps };
}

export function validateFollowUpInput(args: {
  dueDate: string;
  dueTime: string;
  note: string;
}): { ok: true } | { ok: false; message: string } {
  if (!isValidIsoDate(args.dueDate)) {
    return { ok: false, message: 'Choose a valid follow-up date.' };
  }
  if (!isValidTimeHHmm(args.dueTime)) {
    return { ok: false, message: 'Choose a valid follow-up time (HH:MM).' };
  }
  const trimmed = args.note.trim();
  if (trimmed.length < 2 || trimmed.length > 240) {
    return { ok: false, message: 'Enter a short follow-up note or reason (2–240 characters).' };
  }
  return { ok: true };
}
