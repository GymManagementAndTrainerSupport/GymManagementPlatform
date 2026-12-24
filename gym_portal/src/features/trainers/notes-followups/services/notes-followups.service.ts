import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { getTrainerMembers } from '../../members/services/trainer-members.service';
import {
  canChangeFollowUpStatus,
  isFollowUpEditable,
  validateClientNoteInput,
  validateFollowUpInput,
} from '../lib/notes-followups-rules';
import { mockNotesFollowUpsStore } from '../mocks/notes-followups.mock';
import type {
  ClientNote,
  ClientNoteFieldErrors,
  ClientNoteInput,
  FollowUpFieldErrors,
  FollowUpInput,
  FollowUpTask,
  FollowUpTaskStatus,
  NotesFollowUpsData,
  NotesMemberOption,
  NotesTrainerContext,
} from '../types/notes-followups.types';

// Trainer Client Notes & Follow-ups data-access layer.
//
// TODO(api): gym_services and src/shared/lib/api-client.ts have no private client notes or
// trainer follow-up endpoints yet (no OpenAPI contract). Expected endpoints scoped to the
// signed-in trainer and active gym (notes strictly hidden from members per SRS privacy rules):
//   GET    /trainer/notes                  -> ClientNote[]
//   GET    /trainer/notes/{id}             -> ClientNote | 404
//   POST   /trainer/notes                  -> ClientNoteInput -> ClientNote
//   PATCH  /trainer/notes/{id}             -> { title: string; content: string } -> ClientNote
//   DELETE /trainer/notes/{id}
//   GET    /trainer/follow-ups             -> FollowUpTask[]
//   POST   /trainer/follow-ups             -> FollowUpInput -> FollowUpTask
//   PATCH  /trainer/follow-ups/{id}        -> FollowUpInput -> FollowUpTask
//   PATCH  /trainer/follow-ups/{id}/status -> { status: FollowUpTaskStatus } -> FollowUpTask

export class NotesFollowUpsUnavailableError extends Error {
  constructor(
    message = 'Client Notes & Follow-ups is not connected to a live backend API yet.'
  ) {
    super(message);
    this.name = 'NotesFollowUpsUnavailableError';
  }
}

export type NoteSaveResult =
  | { ok: true; note: ClientNote }
  | { ok: false; reason: 'invalid'; errors: ClientNoteFieldErrors }
  | { ok: false; reason: 'not_found' };

export type FollowUpSaveResult =
  | { ok: true; followUp: FollowUpTask }
  | { ok: false; reason: 'invalid'; errors: FollowUpFieldErrors }
  | { ok: false; reason: 'not_found' | 'not_editable' | 'not_allowed' };

function requireMocks() {
  if (!isMockDataEnabled()) throw new NotesFollowUpsUnavailableError();
}

const ownRecord = (ctx: NotesTrainerContext) => (item: { trainerId: string; gymId: string }) =>
  item.trainerId === ctx.trainerId && item.gymId === (ctx.gymId ?? 'mock-gym-a');

export async function getNotesFollowUpsData(
  ctx: NotesTrainerContext,
  referenceDate: Date = new Date()
): Promise<NotesFollowUpsData> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const assignedIds = new Set(members.map((m) => m.id));
  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);

  const notes = store.notes
    .filter((n) => ownRecord(ctx)(n) && assignedIds.has(n.memberId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const followUps = store.followUps
    .filter((f) => ownRecord(ctx)(f) && assignedIds.has(f.memberId))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.updatedAt.localeCompare(a.updatedAt));

  return {
    notes: structuredClone(notes),
    followUps: structuredClone(followUps),
    members: members.map((m) => ({
      id: m.id,
      fullName: m.fullName,
      initials: m.initials,
      memberCode: m.memberCode,
      branchName: m.branchName,
      fitnessGoal: m.fitnessGoal,
    })),
    todayDate: referenceDate.toISOString().slice(0, 10),
    source: 'mock',
  };
}

export async function getClientNote(
  ctx: NotesTrainerContext,
  noteId: string,
  referenceDate: Date = new Date()
): Promise<{ note: ClientNote | null; member: NotesMemberOption | null }> {
  const data = await getNotesFollowUpsData(ctx, referenceDate);
  const note = data.notes.find((n) => n.id === noteId) ?? null;
  const member = note ? data.members.find((m) => m.id === note.memberId) ?? null : null;
  return { note, member };
}

export async function createClientNote(
  ctx: NotesTrainerContext,
  input: ClientNoteInput,
  referenceDate: Date = new Date()
): Promise<NoteSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const errors = validateClientNoteInput(input);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) errors.memberId = 'This member is not assigned to you.';
  if (Object.keys(errors).length > 0 || !member) {
    return { ok: false, reason: 'invalid', errors };
  }

  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);
  const nowIso = new Date().toISOString();
  const note: ClientNote = {
    id: `note-${++store.seq}`,
    trainerId: ctx.trainerId,
    gymId,
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    memberCode: member.memberCode,
    title: input.title.trim(),
    content: input.content.trim(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.notes.unshift(note);
  return { ok: true, note: structuredClone(note) };
}

export async function updateClientNote(
  ctx: NotesTrainerContext,
  noteId: string,
  input: ClientNoteInput,
  referenceDate: Date = new Date()
): Promise<NoteSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);
  const existing = store.notes.find((n) => n.id === noteId && ownRecord(ctx)(n));
  if (!existing || !members.some((m) => m.id === existing.memberId)) {
    return { ok: false, reason: 'not_found' };
  }

  const errors = validateClientNoteInput({ ...input, memberId: existing.memberId });
  if (Object.keys(errors).length > 0) {
    return { ok: false, reason: 'invalid', errors };
  }

  existing.title = input.title.trim();
  existing.content = input.content.trim();
  existing.updatedAt = new Date().toISOString();
  return { ok: true, note: structuredClone(existing) };
}

export async function deleteClientNote(
  ctx: NotesTrainerContext,
  noteId: string,
  referenceDate: Date = new Date()
): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);
  const idx = store.notes.findIndex((n) => n.id === noteId && ownRecord(ctx)(n));
  if (idx === -1) return { ok: false, reason: 'not_found' };
  store.notes.splice(idx, 1);
  return { ok: true };
}

export async function createFollowUpTask(
  ctx: NotesTrainerContext,
  input: FollowUpInput,
  referenceDate: Date = new Date()
): Promise<FollowUpSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const errors = validateFollowUpInput(input);
  const member = members.find((m) => m.id === input.memberId);
  if (!member && !errors.memberId) errors.memberId = 'This member is not assigned to you.';
  if (Object.keys(errors).length > 0 || !member) {
    return { ok: false, reason: 'invalid', errors };
  }

  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);
  const nowIso = new Date().toISOString();
  const followUp: FollowUpTask = {
    id: `fup-${++store.seq}`,
    trainerId: ctx.trainerId,
    gymId,
    memberId: member.id,
    memberName: member.fullName,
    memberInitials: member.initials,
    memberCode: member.memberCode,
    reason: input.reason.trim(),
    dueDate: input.dueDate,
    status: 'OPEN',
    completedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.followUps.push(followUp);
  return { ok: true, followUp: structuredClone(followUp) };
}

export async function updateFollowUpTask(
  ctx: NotesTrainerContext,
  followUpId: string,
  input: FollowUpInput,
  referenceDate: Date = new Date()
): Promise<FollowUpSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);
  const existing = store.followUps.find((f) => f.id === followUpId && ownRecord(ctx)(f));
  if (!existing || !members.some((m) => m.id === existing.memberId)) {
    return { ok: false, reason: 'not_found' };
  }
  if (!isFollowUpEditable(existing)) {
    return { ok: false, reason: 'not_editable' };
  }

  const errors = validateFollowUpInput({ ...input, memberId: existing.memberId });
  if (Object.keys(errors).length > 0) {
    return { ok: false, reason: 'invalid', errors };
  }

  existing.dueDate = input.dueDate;
  existing.reason = input.reason.trim();
  existing.updatedAt = new Date().toISOString();
  return { ok: true, followUp: structuredClone(existing) };
}

export async function setFollowUpTaskStatus(
  ctx: NotesTrainerContext,
  followUpId: string,
  status: FollowUpTaskStatus,
  referenceDate: Date = new Date()
): Promise<FollowUpSaveResult> {
  requireMocks();
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const { members } = await getTrainerMembers({ trainerId: ctx.trainerId, gymId });
  const store = mockNotesFollowUpsStore(ctx.trainerId, gymId, referenceDate);
  const existing = store.followUps.find((f) => f.id === followUpId && ownRecord(ctx)(f));
  if (!existing || !members.some((m) => m.id === existing.memberId)) {
    return { ok: false, reason: 'not_found' };
  }
  if (!canChangeFollowUpStatus(existing.status, status)) {
    return { ok: false, reason: 'not_allowed' };
  }

  const nowIso = new Date().toISOString();
  existing.status = status;
  existing.completedAt = status === 'DONE' ? nowIso : null;
  existing.updatedAt = nowIso;
  return { ok: true, followUp: structuredClone(existing) };
}
