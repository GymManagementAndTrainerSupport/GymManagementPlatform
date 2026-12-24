// Trainer Portal Client Notes & Follow-ups types (SRS v2.0).
// Notes are strictly private to the signed-in trainer and never exposed to members.

export type NotesFollowUpsTab = 'notes' | 'follow-ups';

export type FollowUpTaskStatus = 'OPEN' | 'DONE' | 'CANCELLED';

export type FollowUpFilterStatus = 'all' | 'overdue' | 'upcoming' | 'DONE' | 'CANCELLED';

export type ClientNote = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberInitials: string;
  memberCode: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type FollowUpTask = {
  id: string;
  trainerId: string;
  gymId: string;
  memberId: string;
  memberName: string;
  memberInitials: string;
  memberCode: string;
  reason: string;
  /** ISO calendar date YYYY-MM-DD. */
  dueDate: string;
  status: FollowUpTaskStatus;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NotesMemberOption = {
  id: string;
  fullName: string;
  initials: string;
  memberCode: string;
  branchName: string;
  fitnessGoal: string | null;
};

export type NotesFollowUpsData = {
  notes: ClientNote[];
  followUps: FollowUpTask[];
  members: NotesMemberOption[];
  todayDate: string;
  source: 'mock' | 'api';
};

export type NotesTrainerContext = { trainerId: string; gymId: string | undefined };

export type ClientNoteInput = {
  memberId: string;
  title: string;
  content: string;
};

export type ClientNoteFieldErrors = Partial<Record<'memberId' | 'title' | 'content', string>>;

export type FollowUpInput = {
  memberId: string;
  dueDate: string;
  reason: string;
};

export type FollowUpFieldErrors = Partial<Record<'memberId' | 'dueDate' | 'reason', string>>;
