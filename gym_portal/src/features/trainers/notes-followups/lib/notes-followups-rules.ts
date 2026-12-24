import type {
  ClientNoteFieldErrors,
  ClientNoteInput,
  FollowUpFieldErrors,
  FollowUpInput,
  FollowUpTask,
  FollowUpTaskStatus,
} from '../types/notes-followups.types';

export const NOTES_LIMITS = {
  titleMax: 120,
  contentMax: 2500,
  reasonMax: 300,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isFollowUpOverdue(
  task: Pick<FollowUpTask, 'status' | 'dueDate'>,
  todayDate: string
): boolean {
  return task.status === 'OPEN' && task.dueDate < todayDate;
}

export const isFollowUpEditable = (task: Pick<FollowUpTask, 'status'>): boolean =>
  task.status === 'OPEN';

export const canChangeFollowUpStatus = (
  from: FollowUpTaskStatus,
  to: FollowUpTaskStatus
): boolean => from === 'OPEN' && (to === 'DONE' || to === 'CANCELLED');

export function validateClientNoteInput(input: ClientNoteInput): ClientNoteFieldErrors {
  const errors: ClientNoteFieldErrors = {};
  if (!input.memberId) errors.memberId = 'Choose an assigned member.';

  const title = input.title.trim();
  if (!title) errors.title = 'Give the note a concise subject or title.';
  else if (title.length > NOTES_LIMITS.titleMax) {
    errors.title = `Keep the title under ${NOTES_LIMITS.titleMax} characters.`;
  }

  const content = input.content.trim();
  if (!content) errors.content = 'Enter the coaching note.';
  else if (content.length > NOTES_LIMITS.contentMax) {
    errors.content = `Keep the note under ${NOTES_LIMITS.contentMax} characters.`;
  }
  return errors;
}

export function validateFollowUpInput(input: FollowUpInput): FollowUpFieldErrors {
  const errors: FollowUpFieldErrors = {};
  if (!input.memberId) errors.memberId = 'Choose an assigned member.';

  if (!DATE_RE.test(input.dueDate)) {
    errors.dueDate = 'Choose a valid follow-up date.';
  } else {
    const parsed = new Date(`${input.dueDate}T12:00:00Z`);
    if (Number.isNaN(parsed.getTime())) errors.dueDate = 'Choose a valid follow-up date.';
  }

  const reason = input.reason.trim();
  if (!reason) errors.reason = 'Describe the required follow-up action.';
  else if (reason.length > NOTES_LIMITS.reasonMax) {
    errors.reason = `Keep the action description under ${NOTES_LIMITS.reasonMax} characters.`;
  }
  return errors;
}
