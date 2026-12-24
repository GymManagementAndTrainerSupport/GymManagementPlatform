import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  isFollowUpOverdue,
  validateClientNoteInput,
  validateFollowUpInput,
} from '../lib/notes-followups-rules';
import {
  createClientNote,
  createFollowUpTask,
  deleteClientNote,
  getClientNote,
  getNotesFollowUpsData,
  NotesFollowUpsUnavailableError,
  setFollowUpTaskStatus,
  updateClientNote,
  updateFollowUpTask,
} from '../services/notes-followups.service';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };
const fixedNow = new Date('2026-12-24T12:00:00Z');
const todayYmd = '2026-12-24';

describe('notes & follow-ups rules', () => {
  it('detects overdue open follow-ups and validates required note/follow-up fields', () => {
    expect(isFollowUpOverdue({ status: 'OPEN', dueDate: '2026-12-22' }, todayYmd)).toBe(true);
    expect(isFollowUpOverdue({ status: 'OPEN', dueDate: '2026-12-24' }, todayYmd)).toBe(false);
    expect(isFollowUpOverdue({ status: 'DONE', dueDate: '2026-12-20' }, todayYmd)).toBe(false);

    const noteErrors = validateClientNoteInput({ memberId: '', title: '', content: '   ' });
    expect(noteErrors.memberId && noteErrors.title && noteErrors.content).toBeTruthy();

    const fupErrors = validateFollowUpInput({ memberId: '', dueDate: 'bad', reason: '' });
    expect(fupErrors.memberId && fupErrors.dueDate && fupErrors.reason).toBeTruthy();
  });
});

describe('notes & follow-ups service (mock data)', () => {
  beforeAll(() => vi.stubEnv('USE_MOCK_DATA', 'true'));

  it('scopes notes and follow-ups strictly to the signed-in trainer and assigned members', async () => {
    const data = await getNotesFollowUpsData(ctx, fixedNow);
    expect(data.notes.every((n) => n.trainerId === ctx.trainerId)).toBe(true);
    expect(data.notes.map((n) => n.id)).not.toContain('note-901');
    expect(data.followUps.map((f) => f.id)).not.toContain('fup-901');

    const foreignNote = await getClientNote(ctx, 'note-901', fixedNow);
    expect(foreignNote.note).toBeNull();
  });

  it('creates, reads, edits, deletes private notes and refuses unassigned members', async () => {
    const created = await createClientNote(
      ctx,
      {
        memberId: 'mem-101',
        title: '  Squat Tempo Cues  ',
        content: '  Controlled 3-second eccentric on squats.  ',
      },
      fixedNow
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.note.title).toBe('Squat Tempo Cues');
    expect(created.note.content).toBe('Controlled 3-second eccentric on squats.');

    const readBack = await getClientNote(ctx, created.note.id, fixedNow);
    expect(readBack.note?.title).toBe('Squat Tempo Cues');
    expect(readBack.member?.fullName).toBe('Selamawit Bekele');

    const updated = await updateClientNote(
      ctx,
      created.note.id,
      { memberId: 'mem-101', title: 'Updated Squat Cues', content: 'Updated squat cueing note.' },
      fixedNow
    );
    expect(updated.ok && updated.note.title).toBe('Updated Squat Cues');
    expect(updated.ok && updated.note.content).toBe('Updated squat cueing note.');

    const deleted = await deleteClientNote(ctx, created.note.id, fixedNow);
    expect(deleted).toEqual({ ok: true });

    const foreign = await createClientNote(
      ctx,
      { memberId: 'mem-901', title: 'Private', content: 'Should not save' },
      fixedNow
    );
    expect(foreign.ok).toBe(false);
  });

  it('creates, edits, completes, and cancels follow-ups while locking closed tasks', async () => {
    const created = await createFollowUpTask(
      ctx,
      {
        memberId: 'mem-102',
        dueDate: '2026-12-26',
        reason: 'Check forearm comfort during curl progression.',
      },
      fixedNow
    );
    expect(created.ok && created.followUp.status).toBe('OPEN');
    if (!created.ok) return;

    const edited = await updateFollowUpTask(
      ctx,
      created.followUp.id,
      {
        memberId: 'mem-102',
        dueDate: '2026-12-28',
        reason: 'Check forearm comfort and adjust grip width.',
      },
      fixedNow
    );
    expect(edited.ok && edited.followUp.dueDate).toBe('2026-12-28');

    const completed = await setFollowUpTaskStatus(ctx, created.followUp.id, 'DONE', fixedNow);
    expect(completed.ok && completed.followUp.status).toBe('DONE');
    if (completed.ok) expect(completed.followUp.completedAt).toBeTruthy();

    const afterDone = await updateFollowUpTask(
      ctx,
      created.followUp.id,
      { memberId: 'mem-102', dueDate: '2026-12-29', reason: 'Nope' },
      fixedNow
    );
    expect(afterDone).toEqual({ ok: false, reason: 'not_editable' });

    const toCancel = await createFollowUpTask(
      ctx,
      { memberId: 'mem-103', dueDate: '2026-12-27', reason: 'Follow up on holiday travel.' },
      fixedNow
    );
    expect(toCancel.ok).toBe(true);
    if (!toCancel.ok) return;
    const cancelled = await setFollowUpTaskStatus(ctx, toCancel.followUp.id, 'CANCELLED', fixedNow);
    expect(cancelled.ok && cancelled.followUp.status).toBe('CANCELLED');
  });

  it('throws NotesFollowUpsUnavailableError explicitly when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getNotesFollowUpsData(ctx, fixedNow)).rejects.toThrow(
      NotesFollowUpsUnavailableError
    );
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });
});
