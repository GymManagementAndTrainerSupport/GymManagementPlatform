import { createMockDeskMembersDataset } from '@/features/desk/members/mocks/desk-members.mock';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { DESK_INQUIRY_STATUS_META, validateFollowUpInput } from '../lib/desk-inquiries-rules';
import { getOrSeedGymInquiriesStore } from '../mocks/desk-inquiries.mock';
import type {
  AddDeskInquiryNoteInput,
  CompleteDeskFollowUpInput,
  ConvertDeskInquiryInput,
  DeskInquiriesPageData,
  DeskInquiryFollowUp,
  DeskInquiryMutationResult,
  DeskInquiryNote,
  DeskInquiryRecord,
  RescheduleDeskFollowUpInput,
  ScheduleDeskFollowUpInput,
  UpdateDeskInquiryStatusInput,
} from '../types/desk-inquiries.types';

// Receptionist Inquiries & Follow-up Management data-access layer.
//
// TODO(api): gym_services does not yet expose receptionist inquiry/follow-up endpoints.
// When Module 2 / Receptionist workflow endpoints ship, replace the `isMockDataEnabled()`
// branches below with authenticated `apiClient` calls scoped to the active gym (FR-GYM-09,
// FR-GYM-10, FR-MEM-03):
//   GET   /inquiries?status=...
//   PATCH /inquiries/:id/status
//   POST  /inquiries/:id/notes
//   POST  /inquiries/:id/follow-ups
//   PATCH /inquiries/:id/follow-ups/:followUpId
//   POST  /inquiries/:id/convert

export class DeskInquiriesUnavailableError extends Error {
  constructor(message = 'Inquiries service is not connected to a live backend API yet.') {
    super(message);
    this.name = 'DeskInquiriesUnavailableError';
  }
}

function resolveContext(context: {
  gymId?: string;
  gymName?: string;
  receptionistName?: string;
  referenceDate?: Date;
}) {
  const now = context.referenceDate ?? new Date();
  const gymId = context.gymId ?? 'mock-gym-a';
  const gymName = context.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A');
  const receptionistName = context.receptionistName ?? 'Hana Receptionist';
  const todayDate = now.toISOString().slice(0, 10);
  const currentTimeHHmm = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;

  return { now, gymId, gymName, receptionistName, todayDate, currentTimeHHmm };
}

export async function getDeskInquiriesData(context: {
  gymId?: string;
  gymName?: string;
  receptionistName?: string;
  referenceDate?: Date;
}): Promise<DeskInquiriesPageData> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const { now, gymId, gymName, receptionistName, todayDate, currentTimeHHmm } =
    resolveContext(context);

  const membersDataset = createMockDeskMembersDataset({
    gymId,
    gymName,
    referenceDate: now,
  });

  const store = getOrSeedGymInquiriesStore({
    gymId: membersDataset.gym.id,
    gymName: membersDataset.gym.name,
    receptionistName,
    referenceDate: now,
  });

  return {
    generatedAt: now.toISOString(),
    todayDate,
    currentTimeHHmm,
    gym: membersDataset.gym,
    branchOptions: membersDataset.branchOptions.filter((b) => b.isActive),
    planOptions: membersDataset.planOptions,
    trainerOptions: membersDataset.trainerOptions,
    inquiries: [...store.inquiries],
    source: 'mock',
  };
}

export async function updateDeskInquiryStatus(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: UpdateDeskInquiryStatusInput
): Promise<DeskInquiryMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const { now, gymId, gymName, receptionistName } = resolveContext(context);
  const store = getOrSeedGymInquiriesStore({
    gymId,
    gymName,
    receptionistName,
    referenceDate: now,
  });
  const existing = store.inquiries.find((i) => i.id === input.inquiryId && i.gymId === gymId);
  if (!existing) {
    return { ok: false, message: 'Inquiry could not be found for this gym.' };
  }
  if (existing.status === 'CONVERTED') {
    return {
      ok: false,
      message: 'Converted inquiries remain marked Converted for member reference.',
    };
  }
  if (existing.status === input.status) {
    return { ok: true, inquiry: existing, message: 'Inquiry status is already up to date.' };
  }

  const nowIso = now.toISOString();
  store.seq += 1;
  const noteText = input.note?.trim();
  const auditNote: DeskInquiryNote = {
    id: `note-${store.seq}`,
    body: noteText
      ? `Status changed to ${DESK_INQUIRY_STATUS_META[input.status].label}: ${noteText}`
      : `Status updated from ${DESK_INQUIRY_STATUS_META[existing.status].label} to ${DESK_INQUIRY_STATUS_META[input.status].label}.`,
    createdBy: receptionistName,
    createdAt: nowIso,
    kind: 'status',
  };

  const updated: DeskInquiryRecord = {
    ...existing,
    status: input.status,
    notes: [auditNote, ...existing.notes],
    updatedAt: nowIso,
  };
  store.inquiries = store.inquiries.map((i) => (i.id === updated.id ? updated : i));

  return {
    ok: true,
    inquiry: updated,
    message: `Marked ${updated.fullName}'s inquiry as ${DESK_INQUIRY_STATUS_META[updated.status].label}.`,
  };
}

export async function addDeskInquiryNote(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: AddDeskInquiryNoteInput
): Promise<DeskInquiryMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const trimmed = input.body.trim();
  if (trimmed.length < 2 || trimmed.length > 500) {
    return { ok: false, message: 'Enter an inquiry note (2–500 characters).' };
  }

  const { now, gymId, gymName, receptionistName } = resolveContext(context);
  const store = getOrSeedGymInquiriesStore({
    gymId,
    gymName,
    receptionistName,
    referenceDate: now,
  });
  const existing = store.inquiries.find((i) => i.id === input.inquiryId && i.gymId === gymId);
  if (!existing) {
    return { ok: false, message: 'Inquiry could not be found for this gym.' };
  }

  const nowIso = now.toISOString();
  store.seq += 1;
  const note: DeskInquiryNote = {
    id: `note-${store.seq}`,
    body: trimmed,
    createdBy: receptionistName,
    createdAt: nowIso,
    kind: 'note',
  };

  const updated: DeskInquiryRecord = {
    ...existing,
    notes: [note, ...existing.notes],
    updatedAt: nowIso,
  };
  store.inquiries = store.inquiries.map((i) => (i.id === updated.id ? updated : i));

  return { ok: true, inquiry: updated, message: 'Added note to inquiry history.' };
}

export async function scheduleDeskFollowUp(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: ScheduleDeskFollowUpInput
): Promise<DeskInquiryMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const check = validateFollowUpInput({
    dueDate: input.dueDate,
    dueTime: input.dueTime,
    note: input.note,
  });
  if (!check.ok) {
    return { ok: false, message: check.message };
  }

  const { now, gymId, gymName, receptionistName } = resolveContext(context);
  const store = getOrSeedGymInquiriesStore({
    gymId,
    gymName,
    receptionistName,
    referenceDate: now,
  });
  const existing = store.inquiries.find((i) => i.id === input.inquiryId && i.gymId === gymId);
  if (!existing) {
    return { ok: false, message: 'Inquiry could not be found for this gym.' };
  }

  const nowIso = now.toISOString();
  store.seq += 1;
  const followUp: DeskInquiryFollowUp = {
    id: `fu-${store.seq}`,
    dueDate: input.dueDate,
    dueTime: input.dueTime.trim(),
    note: input.note.trim(),
    status: 'PENDING',
    createdBy: receptionistName,
    createdAt: nowIso,
    completedAt: null,
  };

  store.seq += 1;
  const historyNote: DeskInquiryNote = {
    id: `note-${store.seq}`,
    body: `Scheduled follow-up for ${followUp.dueDate} at ${followUp.dueTime}: ${followUp.note}`,
    createdBy: receptionistName,
    createdAt: nowIso,
    kind: 'followup',
  };

  const updated: DeskInquiryRecord = {
    ...existing,
    followUps: [followUp, ...existing.followUps],
    notes: [historyNote, ...existing.notes],
    updatedAt: nowIso,
  };
  store.inquiries = store.inquiries.map((i) => (i.id === updated.id ? updated : i));

  return {
    ok: true,
    inquiry: updated,
    message: `Follow-up scheduled for ${followUp.dueDate} at ${followUp.dueTime}.`,
  };
}

export async function rescheduleDeskFollowUp(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: RescheduleDeskFollowUpInput
): Promise<DeskInquiryMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const { now, gymId, gymName, receptionistName } = resolveContext(context);
  const store = getOrSeedGymInquiriesStore({
    gymId,
    gymName,
    receptionistName,
    referenceDate: now,
  });
  const existing = store.inquiries.find((i) => i.id === input.inquiryId && i.gymId === gymId);
  if (!existing) {
    return { ok: false, message: 'Inquiry could not be found for this gym.' };
  }

  const targetFollowUp = existing.followUps.find((f) => f.id === input.followUpId);
  if (!targetFollowUp) {
    return { ok: false, message: 'Follow-up could not be found.' };
  }
  if (targetFollowUp.status === 'COMPLETED') {
    return { ok: false, message: 'Completed follow-ups cannot be rescheduled.' };
  }

  const nextNote = input.note?.trim() || targetFollowUp.note;
  const check = validateFollowUpInput({
    dueDate: input.dueDate,
    dueTime: input.dueTime,
    note: nextNote,
  });
  if (!check.ok) {
    return { ok: false, message: check.message };
  }

  const nowIso = now.toISOString();
  store.seq += 1;
  const historyNote: DeskInquiryNote = {
    id: `note-${store.seq}`,
    body: `Rescheduled follow-up to ${input.dueDate} at ${input.dueTime.trim()}: ${nextNote}`,
    createdBy: receptionistName,
    createdAt: nowIso,
    kind: 'followup',
  };

  const updated: DeskInquiryRecord = {
    ...existing,
    followUps: existing.followUps.map((f) =>
      f.id === targetFollowUp.id
        ? { ...f, dueDate: input.dueDate, dueTime: input.dueTime.trim(), note: nextNote }
        : f
    ),
    notes: [historyNote, ...existing.notes],
    updatedAt: nowIso,
  };
  store.inquiries = store.inquiries.map((i) => (i.id === updated.id ? updated : i));

  return {
    ok: true,
    inquiry: updated,
    message: `Follow-up rescheduled to ${input.dueDate} at ${input.dueTime.trim()}.`,
  };
}

export async function completeDeskFollowUp(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: CompleteDeskFollowUpInput
): Promise<DeskInquiryMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const { now, gymId, gymName, receptionistName } = resolveContext(context);
  const store = getOrSeedGymInquiriesStore({
    gymId,
    gymName,
    receptionistName,
    referenceDate: now,
  });
  const existing = store.inquiries.find((i) => i.id === input.inquiryId && i.gymId === gymId);
  if (!existing) {
    return { ok: false, message: 'Inquiry could not be found for this gym.' };
  }

  const targetFollowUp = existing.followUps.find((f) => f.id === input.followUpId);
  if (!targetFollowUp) {
    return { ok: false, message: 'Follow-up could not be found.' };
  }
  if (targetFollowUp.status === 'COMPLETED') {
    return { ok: true, inquiry: existing, message: 'Follow-up is already marked completed.' };
  }

  const nowIso = now.toISOString();
  store.seq += 1;
  const historyNote: DeskInquiryNote = {
    id: `note-${store.seq}`,
    body: `Completed follow-up (${targetFollowUp.dueDate} ${targetFollowUp.dueTime}): ${targetFollowUp.note}`,
    createdBy: receptionistName,
    createdAt: nowIso,
    kind: 'followup',
  };

  const updated: DeskInquiryRecord = {
    ...existing,
    followUps: existing.followUps.map((f) =>
      f.id === targetFollowUp.id ? { ...f, status: 'COMPLETED', completedAt: nowIso } : f
    ),
    notes: [historyNote, ...existing.notes],
    updatedAt: nowIso,
  };
  store.inquiries = store.inquiries.map((i) => (i.id === updated.id ? updated : i));

  return { ok: true, inquiry: updated, message: 'Follow-up marked as completed.' };
}

export async function convertDeskInquiryToMember(
  context: {
    gymId?: string;
    gymName?: string;
    receptionistName?: string;
    referenceDate?: Date;
  },
  input: ConvertDeskInquiryInput
): Promise<DeskInquiryMutationResult> {
  if (!isMockDataEnabled()) {
    throw new DeskInquiriesUnavailableError();
  }

  const { now, gymId, gymName, receptionistName } = resolveContext(context);
  const store = getOrSeedGymInquiriesStore({
    gymId,
    gymName,
    receptionistName,
    referenceDate: now,
  });
  const existing = store.inquiries.find((i) => i.id === input.inquiryId && i.gymId === gymId);
  if (!existing) {
    return { ok: false, message: 'Inquiry could not be found for this gym.' };
  }
  if (existing.status === 'CONVERTED') {
    return { ok: false, message: 'This inquiry has already been converted to a member.' };
  }

  const nowIso = now.toISOString();
  store.seq += 1;
  const conversionNote: DeskInquiryNote = {
    id: `note-${store.seq}`,
    body: `Converted to registered member ${input.memberName} (${input.memberCode}).`,
    createdBy: receptionistName,
    createdAt: nowIso,
    kind: 'conversion',
  };

  // Mark remaining pending follow-ups completed since the lead has registered
  const finalizedFollowUps = existing.followUps.map((f) =>
    f.status === 'PENDING' ? { ...f, status: 'COMPLETED' as const, completedAt: nowIso } : f
  );

  const updated: DeskInquiryRecord = {
    ...existing,
    status: 'CONVERTED',
    convertedMemberId: input.memberId,
    convertedMemberCode: input.memberCode,
    convertedAt: nowIso,
    followUps: finalizedFollowUps,
    notes: [conversionNote, ...existing.notes],
    updatedAt: nowIso,
  };
  store.inquiries = store.inquiries.map((i) => (i.id === updated.id ? updated : i));

  return {
    ok: true,
    inquiry: updated,
    message: `Registered ${input.memberName} (${input.memberCode}) and marked inquiry Converted.`,
  };
}
