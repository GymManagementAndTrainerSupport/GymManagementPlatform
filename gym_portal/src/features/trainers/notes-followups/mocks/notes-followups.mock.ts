// ⚠️ DEVELOPMENT SAMPLE DATA — private trainer notes and follow-up reminders for the demo
// trainer's assigned members. Kept in memory on globalThis so creating, editing, completing,
// cancelling, and deleting survive navigation during dev. Out-of-scope records (`note-901`,
// `fup-901`) are included on purpose to verify strict trainer and gym isolation.
import type { ClientNote, FollowUpTask } from '../types/notes-followups.types';

type NotesFollowUpsStore = {
  notes: ClientNote[];
  followUps: FollowUpTask[];
  seq: number;
};

const MEMBER_META: Record<string, { name: string; initials: string; code: string }> = {
  'mem-101': { name: 'Selamawit Bekele', initials: 'SB', code: 'SGA-4821' },
  'mem-102': { name: 'Dawit Tesfaye', initials: 'DT', code: 'SGA-1937' },
  'mem-103': { name: 'Hanna Girma', initials: 'HG', code: 'SGA-6604' },
  'mem-104': { name: 'Biniyam Tadesse', initials: 'BT', code: 'SGA-2215' },
  'mem-105': { name: 'Ruth Alemayehu', initials: 'RA', code: 'SGA-7742' },
  'mem-106': { name: 'Natnael Kebede', initials: 'NK', code: 'SGA-3058' },
  'mem-107': { name: 'Liya Hailu', initials: 'LH', code: 'SGA-9180' },
  'mem-108': { name: 'Ermias Desta', initials: 'ED', code: 'SGA-5473' },
  'mem-901': { name: 'Sample Other Trainer Client', initials: 'SO', code: 'SGA-0001' },
};

function isoDaysOffset(base: Date, days: number): string {
  const copy = new Date(base);
  copy.setUTCHours(10, 0, 0, 0);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy.toISOString();
}

function dateYmdOffset(base: Date, days: number): string {
  return isoDaysOffset(base, days).slice(0, 10);
}

function seedNotes(trainerId: string, gymId: string, now: Date): ClientNote[] {
  const note = (
    id: string,
    memberId: string,
    title: string,
    content: string,
    createdDaysAgo: number,
    updatedDaysAgo = createdDaysAgo,
    owner = trainerId
  ): ClientNote => {
    const m = MEMBER_META[memberId] ?? { name: 'Member', initials: 'M', code: 'SGA-0000' };
    return {
      id,
      trainerId: owner,
      gymId,
      memberId,
      memberName: m.name,
      memberInitials: m.initials,
      memberCode: m.code,
      title,
      content,
      createdAt: isoDaysOffset(now, -createdDaysAgo),
      updatedAt: isoDaysOffset(now, -updatedDaysAgo),
    };
  };

  return [
    note(
      'note-101',
      'mem-101',
      'Squat Depth & Eccentric Tempo Cues',
      'Squat stance looks balanced at parallel depth across all working sets.\n\nKeep cueing a controlled 3-second eccentric tempo before adding load next week. Bar path remains centered over mid-foot even on the final rep of set 4.',
      5,
      2
    ),
    note(
      'note-102',
      'mem-102',
      'Morning Slot Preference & Forearm Check',
      'Prefers morning coaching slots whenever available due to afternoon work meetings.\n\nMentioned mild forearm tightness on heavy cable curls—monitor grip width and consider swapping straight bar for EZ-bar attachment if discomfort persists.',
      12,
      12
    ),
    note(
      'note-103',
      'mem-105',
      'Low-Load Core Stability Progression',
      'Keep spinal loading conservative during warm-ups.\n\nResponded well to bird-dog and dead-bug stability sequence; hip 90/90 switches helped loosen hip capsule mobility prior to light conditioning.',
      16,
      9
    ),
    note(
      'note-104',
      'mem-106',
      '5x5 Rest Interval Discipline',
      'Responds consistently to the 5x5 compound progression structure.\n\nTrack rest intervals strictly at 3 minutes between top sets on squats and bench press to protect bar speed and crisp lockout.',
      21,
      21
    ),
    note(
      'note-105',
      'mem-107',
      'Knee-Friendly Conditioning Adjustments',
      'Avoid high-impact plyometrics and box jumps during conditioning blocks.\n\nTreadmill incline intervals keep heart rate in the target aerobic/anaerobic zone with zero reported knee discomfort afterwards.',
      8,
      8
    ),
    note(
      'note-106',
      'mem-108',
      'Shoulder-Safe Pressing Substitutions',
      'Focusing on scapular retraction and thoracic extension before upper-body work.\n\nKeep vertical overhead barbell pressing substituted with neutral-grip incline dumbbell or landmine pressing until overhead clearance improves.',
      4,
      4
    ),
    note(
      'note-901',
      'mem-901',
      'Hidden Other Trainer Note',
      'Private note belonging to another trainer; must never be returned.',
      3,
      3,
      'demo-user-other-trainer'
    ),
  ];
}

function seedFollowUps(trainerId: string, gymId: string, now: Date): FollowUpTask[] {
  const fup = (
    id: string,
    memberId: string,
    reason: string,
    dueOffsetDays: number,
    status: FollowUpTask['status'],
    completedOffsetDays: number | null,
    createdDaysAgo: number,
    owner = trainerId
  ): FollowUpTask => {
    const m = MEMBER_META[memberId] ?? { name: 'Member', initials: 'M', code: 'SGA-0000' };
    const createdAt = isoDaysOffset(now, -createdDaysAgo);
    return {
      id,
      trainerId: owner,
      gymId,
      memberId,
      memberName: m.name,
      memberInitials: m.initials,
      memberCode: m.code,
      reason,
      dueDate: dateYmdOffset(now, dueOffsetDays),
      status,
      completedAt: completedOffsetDays !== null ? isoDaysOffset(now, completedOffsetDays) : null,
      createdAt,
      updatedAt:
        completedOffsetDays !== null ? isoDaysOffset(now, completedOffsetDays) : createdAt,
    };
  };

  return [
    fup(
      'fup-401',
      'mem-105',
      'Check in after 4 missed sessions and share renewal reminder.',
      -2,
      'OPEN',
      null,
      6
    ),
    fup(
      'fup-402',
      'mem-103',
      'Reconnect after 17 days without branch check-in.',
      -1,
      'OPEN',
      null,
      5
    ),
    fup(
      'fup-403',
      'mem-102',
      'Confirm membership renewal plan before current term ends.',
      2,
      'OPEN',
      null,
      3
    ),
    fup(
      'fup-404',
      'mem-108',
      'Review posture warm-up mobility feedback after Friday session.',
      4,
      'OPEN',
      null,
      2
    ),
    fup(
      'fup-405',
      'mem-101',
      'Verify Phase 2 squat load progression and post-session recovery.',
      -4,
      'DONE',
      -3,
      10
    ),
    fup(
      'fup-406',
      'mem-107',
      'Complete knee-comfort check after introducing treadmill incline intervals.',
      -7,
      'DONE',
      -7,
      14
    ),
    fup(
      'fup-407',
      'mem-104',
      'Follow up on initial fitness profile questionnaire before travel.',
      -5,
      'CANCELLED',
      null,
      11
    ),
    fup(
      'fup-901',
      'mem-901',
      'Other trainer follow-up; must never be returned.',
      1,
      'OPEN',
      null,
      2,
      'demo-user-other-trainer'
    ),
  ];
}

export function mockNotesFollowUpsStore(
  trainerId: string,
  gymId: string,
  referenceDate: Date = new Date()
): NotesFollowUpsStore {
  const all = ((globalThis as { __mockTrainerNotesFollowUps?: Map<string, NotesFollowUpsStore> })
    .__mockTrainerNotesFollowUps ??= new Map());
  const key = `${trainerId}:${gymId}`;
  let store = all.get(key);
  if (!store) {
    store = {
      notes: seedNotes(trainerId, gymId, referenceDate),
      followUps: seedFollowUps(trainerId, gymId, referenceDate),
      seq: 500,
    };
    all.set(key, store);
  }
  return store;
}
