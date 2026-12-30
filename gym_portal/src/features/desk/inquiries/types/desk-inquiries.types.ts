import type {
  DeskBranchOption,
  DeskPlanOption,
  DeskTrainerOption,
} from '@/features/desk/members/types/desk-members.types';

export type DeskInquiryStatus = 'NEW' | 'CONTACTED' | 'INTERESTED' | 'CONVERTED' | 'CLOSED';

export type DeskInquirySource = 'WEBSITE' | 'WALK_IN' | 'PHONE';

export type DeskInquiryType =
  'MEMBERSHIP' | 'PERSONAL_TRAINING' | 'FACILITIES_TOUR' | 'CORPORATE' | 'GENERAL';

export type DeskInquiryFollowUpStatus = 'PENDING' | 'COMPLETED';

export type DeskInquiryNoteKind = 'note' | 'status' | 'followup' | 'conversion';

export type DeskInquiryNote = {
  id: string;
  body: string;
  createdBy: string;
  createdAt: string;
  kind: DeskInquiryNoteKind;
};

export type DeskInquiryFollowUp = {
  id: string;
  dueDate: string;
  dueTime: string;
  note: string;
  status: DeskInquiryFollowUpStatus;
  createdBy: string;
  createdAt: string;
  completedAt: string | null;
};

export type DeskInquiryRecord = {
  id: string;
  gymId: string;
  branchId: string | null;
  branchName: string;
  fullName: string;
  phone: string;
  email: string | null;
  source: DeskInquirySource;
  inquiryType: DeskInquiryType;
  subject: string;
  message: string;
  interestedPlanId: string | null;
  interestedPlanName: string | null;
  status: DeskInquiryStatus;
  inquiryDate: string;
  convertedMemberId: string | null;
  convertedMemberCode: string | null;
  convertedAt: string | null;
  notes: DeskInquiryNote[];
  followUps: DeskInquiryFollowUp[];
  updatedAt: string;
};

export type DeskInquiriesFilter = 'all' | DeskInquiryStatus;

export type DeskInquiriesQuery = {
  search: string;
  status: DeskInquiriesFilter;
  followUpsDueOnly: boolean;
  page: number;
};

export type DeskInquiriesPageData = {
  generatedAt: string;
  todayDate: string;
  currentTimeHHmm: string;
  gym: {
    id: string;
    name: string;
  };
  branchOptions: DeskBranchOption[];
  planOptions: DeskPlanOption[];
  trainerOptions: DeskTrainerOption[];
  inquiries: DeskInquiryRecord[];
  source: 'mock' | 'api';
};

export type UpdateDeskInquiryStatusInput = {
  inquiryId: string;
  status: Exclude<DeskInquiryStatus, 'CONVERTED'>;
  note?: string;
};

export type AddDeskInquiryNoteInput = {
  inquiryId: string;
  body: string;
};

export type ScheduleDeskFollowUpInput = {
  inquiryId: string;
  dueDate: string;
  dueTime: string;
  note: string;
};

export type RescheduleDeskFollowUpInput = {
  inquiryId: string;
  followUpId: string;
  dueDate: string;
  dueTime: string;
  note?: string;
};

export type CompleteDeskFollowUpInput = {
  inquiryId: string;
  followUpId: string;
};

export type ConvertDeskInquiryInput = {
  inquiryId: string;
  memberId: string;
  memberCode: string;
  memberName: string;
};

export type DeskInquiryMutationResult =
  { ok: true; inquiry: DeskInquiryRecord; message: string } | { ok: false; message: string };
