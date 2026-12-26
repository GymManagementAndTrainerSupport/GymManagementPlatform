import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toSharedMemberConversation } from '@/features/trainers/messages/lib/messages-rules';
import { resetMockMessagesStoreForTests } from '@/features/trainers/messages/mocks/trainer-messages.mock';
import {
  getMemberConversationMessages,
  getMemberMessagesInbox,
  markMemberConversationRead,
  MemberMessagesUnavailableError,
  sendMemberMessage,
} from '@/features/trainers/messages/services/trainer-messages.service';
import {
  applyIncomingRealtimeEvent,
  filterSharedConversations,
} from '@/shared/utils/messages-rules';

const ctx = { memberId: 'demo-user-member', gymId: 'mock-gym-a' };
const fixedNow = new Date('2026-12-26T12:00:00Z');

describe('Member Portal — Messages (unified service & shared rules)', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockMessagesStoreForTests();
  });

  it('scopes conversations strictly to the signed-in member and gym (FR-MSG-05)', async () => {
    const inbox = await getMemberMessagesInbox(ctx, { referenceDate: fixedNow });

    expect(inbox.conversations.length).toBeGreaterThanOrEqual(3);
    expect(inbox.conversations.every((c) => c.memberId === ctx.memberId && c.gymId === ctx.gymId)).toBe(
      true
    );
    expect(inbox.conversations.map((c) => c.id)).not.toContain('conv-mbr-other');
    expect(inbox.conversations.map((c) => c.id)).not.toContain('conv-101');

    const shared = inbox.conversations.map(toSharedMemberConversation);
    expect(filterSharedConversations(shared, 'Yonas')).toHaveLength(1);

    const foreignThread = await getMemberConversationMessages(ctx, 'conv-mbr-other', {
      referenceDate: fixedNow,
    });
    expect(foreignThread).toBeNull();
  });

  it('paginates older history chronologically without overlap (FR-MSG-02)', async () => {
    const latest = await getMemberConversationMessages(ctx, 'conv-mbr-yonas', {
      limit: 12,
      referenceDate: fixedNow,
    });
    expect(latest).not.toBeNull();
    expect(latest!.messages).toHaveLength(12);
    expect(latest!.hasMoreOlder).toBe(true);

    const older = await getMemberConversationMessages(ctx, 'conv-mbr-yonas', {
      beforeId: latest!.nextBeforeId,
      limit: 12,
      referenceDate: fixedNow,
    });
    expect(older!.messages).toHaveLength(3); // 15 total - 12 latest = 3 older
    expect(older!.hasMoreOlder).toBe(false);

    const olderIds = new Set(older!.messages.map((m) => m.id));
    expect(latest!.messages.some((m) => olderIds.has(m.id))).toBe(false);
  });

  it('marks unread trainer messages read, sends deduplicated member messages, and blocks ended threads', async () => {
    const before = await getMemberMessagesInbox(ctx, { referenceDate: fixedNow });
    expect(before.conversations.find((c) => c.id === 'conv-mbr-yonas')?.unreadCount).toBe(2);

    const readRes = await markMemberConversationRead(ctx, 'conv-mbr-yonas', fixedNow);
    expect(readRes.ok).toBe(true);
    if (readRes.ok) expect(readRes.updatedCount).toBe(2);

    const afterRead = await getMemberMessagesInbox(ctx, { referenceDate: fixedNow });
    expect(afterRead.conversations.find((c) => c.id === 'conv-mbr-yonas')?.unreadCount).toBe(0);

    const send1 = await sendMemberMessage(
      ctx,
      {
        conversationId: 'conv-mbr-yonas',
        body: '  Can we keep 09:00 AM tomorrow?  ',
        clientTempId: 'mbr-temp-1',
      },
      fixedNow
    );
    const send2 = await sendMemberMessage(
      ctx,
      {
        conversationId: 'conv-mbr-yonas',
        body: 'Can we keep 09:00 AM tomorrow?',
        clientTempId: 'mbr-temp-1',
      },
      fixedNow
    );
    expect(send1.ok && send2.ok).toBe(true);
    if (send1.ok && send2.ok) {
      expect(send1.message.id).toBe(send2.message.id);
      expect(send1.message.senderRole).toBe('MEMBER');
      expect(send1.conversation.lastMessagePreview).toBe('Can we keep 09:00 AM tomorrow?');
    }

    // Ended assignment stays readable but refuses new messages (FR-MSG-04)
    const endedHistory = await getMemberConversationMessages(ctx, 'conv-mbr-ended', {
      referenceDate: fixedNow,
    });
    expect(endedHistory?.messages.length).toBeGreaterThan(0);

    const sendEnded = await sendMemberMessage(
      ctx,
      { conversationId: 'conv-mbr-ended', body: 'Hello again' },
      fixedNow
    );
    expect(sendEnded.ok).toBe(false);
    if (!sendEnded.ok) expect(sendEnded.reason).toBe('assignment_ended');
  });

  it('reconciles incoming trainer real-time messages cleanly for member unread counts', async () => {
    const inbox = await getMemberMessagesInbox(ctx, { referenceDate: fixedNow });
    const sharedConvs = inbox.conversations.map(toSharedMemberConversation);

    const incomingFromHanna = {
      id: 'msg-rt-mbr-1',
      conversationId: 'conv-mbr-hanna',
      senderId: 'trainer-hanna-coach',
      senderRole: 'TRAINER' as const,
      body: 'Looking forward to our consultation!',
      sentAt: '2026-12-26T13:00:00.000Z',
      readAt: null,
      deliveryStatus: 'DELIVERED' as const,
    };

    const next = applyIncomingRealtimeEvent(
      { conversations: sharedConvs, messagesByConversation: {} },
      { type: 'message.created', conversationId: 'conv-mbr-hanna', message: incomingFromHanna },
      'conv-mbr-yonas',
      'MEMBER'
    );

    const hannaAfter = next.conversations.find((c) => c.id === 'conv-mbr-hanna');
    expect(hannaAfter?.unreadCount).toBe(2); // 1 initial unread + 1 realtime message
    expect(hannaAfter?.lastMessagePreview).toBe('Looking forward to our consultation!');
  });

  it('throws MemberMessagesUnavailableError when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberMessagesInbox(ctx, { referenceDate: fixedNow })).rejects.toBeInstanceOf(
      MemberMessagesUnavailableError
    );
  });
});
