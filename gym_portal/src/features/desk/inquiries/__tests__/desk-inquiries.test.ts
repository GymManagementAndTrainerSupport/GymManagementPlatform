import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMockDeskMembersForTest } from '@/features/desk/members/mocks/desk-members.mock';
import { registerDeskMember } from '@/features/desk/members/services/desk-members.service';
import {
  DEFAULT_DESK_INQUIRIES_QUERY,
  applyDeskInquiriesQuery,
  countDeskInquiries,
  getNextFollowUpSummary,
  isFollowUpOverdue,
} from '../lib/desk-inquiries-rules';
import { resetMockDeskInquiriesForTest } from '../mocks/desk-inquiries.mock';
import {
  DeskInquiriesUnavailableError,
  addDeskInquiryNote,
  completeDeskFollowUp,
  convertDeskInquiryToMember,
  getDeskInquiriesData,
  rescheduleDeskFollowUp,
  scheduleDeskFollowUp,
  updateDeskInquiryStatus,
} from '../services/desk-inquiries.service';

const fixedNow = new Date('2026-12-29T12:00:00.000Z');
const TODAY = '2026-12-29';

describe('receptionist inquiries, follow-ups, and member conversion', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskMembersForTest();
    resetMockDeskInquiriesForTest();
  });

  afterEach(() => {
    resetMockDeskMembersForTest();
    resetMockDeskInquiriesForTest();
    vi.unstubAllEnvs();
  });

  it('scopes inquiries to active gym and throws DeskInquiriesUnavailableError when mock mode is disabled', async () => {
    const gymA = await getDeskInquiriesData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const gymB = await getDeskInquiriesData({ gymId: 'mock-gym-b', referenceDate: fixedNow });

    expect(gymA.inquiries.every((i) => i.gymId === 'mock-gym-a')).toBe(true);
    expect(gymB.inquiries.every((i) => i.gymId === 'mock-gym-b')).toBe(true);

    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getDeskInquiriesData({ gymId: 'mock-gym-a', referenceDate: fixedNow })
    ).rejects.toBeInstanceOf(DeskInquiriesUnavailableError);
  });

  it('filters by all 5 statuses, searches inquiries, and accurately identifies overdue follow-ups', async () => {
    const data = await getDeskInquiriesData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const counts = countDeskInquiries(data.inquiries, TODAY, '12:00');

    expect(counts.statusCounts.NEW).toBeGreaterThanOrEqual(2);
    expect(counts.statusCounts.CONTACTED).toBeGreaterThanOrEqual(1);
    expect(counts.statusCounts.INTERESTED).toBeGreaterThanOrEqual(1);
    expect(counts.statusCounts.CONVERTED).toBeGreaterThanOrEqual(1);
    expect(counts.statusCounts.CLOSED).toBeGreaterThanOrEqual(1);
    expect(counts.overdueFollowUps).toBeGreaterThanOrEqual(2);

    const interestedOnly = applyDeskInquiriesQuery(
      data.inquiries,
      { ...DEFAULT_DESK_INQUIRIES_QUERY, status: 'INTERESTED' },
      TODAY,
      '12:00'
    );
    expect(interestedOnly.every((i) => i.status === 'INTERESTED')).toBe(true);

    const dueOnly = applyDeskInquiriesQuery(
      data.inquiries,
      { ...DEFAULT_DESK_INQUIRIES_QUERY, followUpsDueOnly: true },
      TODAY,
      '12:00'
    );
    expect(dueOnly.length).toBeGreaterThanOrEqual(3);
    expect(getNextFollowUpSummary(dueOnly[0], TODAY, '12:00')?.isOverdue).toBe(true);

    const searched = applyDeskInquiriesQuery(
      data.inquiries,
      { ...DEFAULT_DESK_INQUIRIES_QUERY, search: 'Mahlet' },
      TODAY,
      '12:00'
    );
    expect(searched.map((i) => i.id)).toEqual(['inq-a-101']);
  });

  it('updates inquiry status, records notes, and schedules, reschedules & completes follow-ups', async () => {
    const statusRes = await updateDeskInquiryStatus(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      { inquiryId: 'inq-a-104', status: 'CONTACTED' }
    );
    expect(statusRes.ok).toBe(true);
    if (!statusRes.ok) return;
    expect(statusRes.inquiry.status).toBe('CONTACTED');

    const noteRes = await addDeskInquiryNote(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      { inquiryId: 'inq-a-104', body: 'Quoted corporate rate for 5 team members.' }
    );
    expect(noteRes.ok).toBe(true);
    if (!noteRes.ok) return;
    expect(noteRes.inquiry.notes[0].body).toContain('Quoted corporate rate');

    const schedRes = await scheduleDeskFollowUp(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      {
        inquiryId: 'inq-a-104',
        dueDate: '2026-12-30',
        dueTime: '11:00',
        note: 'Call HR coordinator for team roster',
      }
    );
    expect(schedRes.ok).toBe(true);
    if (!schedRes.ok) return;
    const followUp = schedRes.inquiry.followUps[0];
    expect(followUp.status).toBe('PENDING');
    expect(isFollowUpOverdue(followUp, TODAY, '12:00')).toBe(false);

    const reschedRes = await rescheduleDeskFollowUp(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      {
        inquiryId: 'inq-a-104',
        followUpId: followUp.id,
        dueDate: '2026-12-31',
        dueTime: '15:30',
      }
    );
    expect(reschedRes.ok).toBe(true);
    if (!reschedRes.ok) return;
    expect(reschedRes.inquiry.followUps[0].dueDate).toBe('2026-12-31');

    const completeRes = await completeDeskFollowUp(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      { inquiryId: 'inq-a-104', followUpId: followUp.id }
    );
    expect(completeRes.ok).toBe(true);
    if (!completeRes.ok) return;
    expect(completeRes.inquiry.followUps[0].status).toBe('COMPLETED');
  });

  it('converts an interested inquiry via existing member registration while preserving inquiry history', async () => {
    const data = await getDeskInquiriesData({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const mahletInquiry = data.inquiries.find((i) => i.id === 'inq-a-101')!;

    const regRes = await registerDeskMember(
      { gymId: 'mock-gym-a', gymName: 'Sample Gym A', referenceDate: fixedNow },
      {
        fullName: mahletInquiry.fullName,
        phone: mahletInquiry.phone,
        email: mahletInquiry.email ?? '',
        gender: 'FEMALE',
        dateOfBirth: '1997-04-12',
        branchId: mahletInquiry.branchId ?? data.branchOptions[0].id,
        inviteMethod: 'EMAIL',
        assignedTrainerId: '',
        sellPlan: false,
        planId: '',
        startDate: TODAY,
      }
    );
    expect(regRes.ok).toBe(true);
    if (!regRes.ok) return;

    const convertRes = await convertDeskInquiryToMember(
      { gymId: 'mock-gym-a', receptionistName: 'Hana Receptionist', referenceDate: fixedNow },
      {
        inquiryId: mahletInquiry.id,
        memberId: regRes.member.id,
        memberCode: regRes.member.memberCode,
        memberName: regRes.member.fullName,
      }
    );
    expect(convertRes.ok).toBe(true);
    if (!convertRes.ok) return;

    expect(convertRes.inquiry.status).toBe('CONVERTED');
    expect(convertRes.inquiry.convertedMemberId).toBe(regRes.member.id);
    expect(convertRes.inquiry.convertedMemberCode).toBe(regRes.member.memberCode);
    // Preserves prior inquiry notes alongside new conversion log
    expect(convertRes.inquiry.notes.some((n) => n.kind === 'note')).toBe(true);
    expect(convertRes.inquiry.notes.some((n) => n.kind === 'conversion')).toBe(true);
    // Already-converted inquiry cannot be downgraded to CLOSED
    const reopenAttempt = await updateDeskInquiryStatus(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      { inquiryId: mahletInquiry.id, status: 'CLOSED' }
    );
    expect(reopenAttempt.ok).toBe(false);
  });
});
