import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyIncomingMessageEvent,
  filterConversations,
  mergeMessagesChronologically,
  validateMessageBody,
} from '../lib/messages-rules';
import { resetMockMessagesStoreForTests } from '../mocks/trainer-messages.mock';
import {
  getConversationMessages,
  getTrainerMessagesInbox,
  markConversationRead,
  sendTrainerMessage,
  TrainerMessagesUnavailableError,
} from '../services/trainer-messages.service';

const ctx = { trainerId: 'demo-user-trainer', gymId: 'mock-gym-a' };
const fixedNow = new Date('2026-12-24T12:00:00Z');

describe('trainer messages rules & real-time state reconciliation', () => {
  it('validates empty or oversized messages and filters conversations cleanly', async () => {
    expect(validateMessageBody('   \n  ').ok).toBe(false);
    expect(validateMessageBody('a'.repeat(2001)).ok).toBe(false);
    expect(validateMessageBody('  Great work today  ')).toEqual({
      ok: true,
      body: 'Great work today',
    });

    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockMessagesStoreForTests();
    const inbox = await getTrainerMessagesInbox(ctx, { referenceDate: fixedNow });
    expect(filterConversations(inbox.conversations, 'Dawit')).toHaveLength(1);
    expect(
      filterConversations(inbox.conversations, '', 'UNREAD').every((c) => c.unreadCount > 0)
    ).toBe(true);
  });

  it('deduplicates real-time events, avoids mixing threads, and updates unread counts', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockMessagesStoreForTests();
    const inbox = await getTrainerMessagesInbox(ctx, { referenceDate: fixedNow });
    const conv101 = inbox.conversations.find((c) => c.id === 'conv-101')!;
    const page101 = await getConversationMessages(ctx, 'conv-101', { referenceDate: fixedNow });

    const incomingMsg = {
      id: 'msg-rt-1',
      conversationId: 'conv-102',
      senderId: 'mem-102',
      senderRole: 'MEMBER' as const,
      body: 'Realtime check-in question!',
      sentAt: '2026-12-24T13:00:00.000Z',
      readAt: null,
      deliveryStatus: 'DELIVERED' as const,
    };

    // Active conversation is conv-101, so incoming message in conv-102 increments conv-102 unread only
    // and never mixes into conv-101 messages.
    const state1 = applyIncomingMessageEvent(
      {
        conversations: inbox.conversations,
        messagesByConversation: { 'conv-101': page101!.messages },
      },
      { type: 'message.created', conversationId: 'conv-102', message: incomingMsg },
      'conv-101'
    );

    const state2 = applyIncomingMessageEvent(
      state1,
      { type: 'message.created', conversationId: 'conv-102', message: incomingMsg },
      'conv-101'
    );

    const conv102After = state2.conversations.find((c) => c.id === 'conv-102')!;
    expect(conv102After.unreadCount).toBe(3); // was 2 + 1 unique realtime message (not 4!)
    expect(state2.messagesByConversation['conv-102']).toHaveLength(1);
    expect(
      state2.messagesByConversation['conv-101'].every((m) => m.conversationId === 'conv-101')
    ).toBe(true);

    // Reconciling an optimistic message with its persisted record avoids duplicates.
    const reconciled = mergeMessagesChronologically(
      [
        {
          id: 'temp-1',
          clientTempId: 'temp-1',
          conversationId: conv101.id,
          senderId: ctx.trainerId,
          senderRole: 'TRAINER',
          body: 'Keep elbows tucked.',
          sentAt: '2026-12-24T13:05:00.000Z',
          readAt: null,
          deliveryStatus: 'SENDING',
        },
      ],
      [
        {
          id: 'msg-9999',
          clientTempId: 'temp-1',
          conversationId: conv101.id,
          senderId: ctx.trainerId,
          senderRole: 'TRAINER',
          body: 'Keep elbows tucked.',
          sentAt: '2026-12-24T13:05:01.000Z',
          readAt: null,
          deliveryStatus: 'SENT',
        },
      ]
    );
    expect(reconciled).toHaveLength(1);
    expect(reconciled[0].id).toBe('msg-9999');
    expect(reconciled[0].deliveryStatus).toBe('SENT');
  });
});

describe('trainer messages service (mock data)', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockMessagesStoreForTests();
  });

  it('scopes conversations strictly to the signed-in trainer and gym (FR-MSG-05)', async () => {
    const inbox = await getTrainerMessagesInbox(ctx, { referenceDate: fixedNow });
    expect(
      inbox.conversations.every((c) => c.trainerId === ctx.trainerId && c.gymId === ctx.gymId)
    ).toBe(true);
    expect(inbox.conversations.map((c) => c.id)).not.toContain('conv-901');
    expect(inbox.conversations.map((c) => c.id)).not.toContain('conv-902');

    const foreignThread = await getConversationMessages(ctx, 'conv-901', {
      referenceDate: fixedNow,
    });
    expect(foreignThread).toBeNull();
  });

  it('paginates older message history chronologically without overlap (FR-MSG-02)', async () => {
    const latestPage = await getConversationMessages(ctx, 'conv-101', {
      limit: 12,
      referenceDate: fixedNow,
    });
    expect(latestPage).not.toBeNull();
    expect(latestPage!.messages).toHaveLength(12);
    expect(latestPage!.hasMoreOlder).toBe(true);
    expect(latestPage!.nextBeforeId).toBe(latestPage!.messages[0].id);

    const olderPage = await getConversationMessages(ctx, 'conv-101', {
      beforeId: latestPage!.nextBeforeId,
      limit: 12,
      referenceDate: fixedNow,
    });
    expect(olderPage!.messages).toHaveLength(6);
    expect(olderPage!.hasMoreOlder).toBe(false);

    const olderIds = new Set(olderPage!.messages.map((m) => m.id));
    expect(latestPage!.messages.some((m) => olderIds.has(m.id))).toBe(false);
  });

  it('marks unread messages read when opened and sends deduplicated messages (FR-MSG-01, FR-MSG-03)', async () => {
    const before = await getTrainerMessagesInbox(ctx, { referenceDate: fixedNow });
    expect(before.conversations.find((c) => c.id === 'conv-102')?.unreadCount).toBe(2);

    const readResult = await markConversationRead(ctx, 'conv-102', fixedNow);
    expect(readResult.ok).toBe(true);
    if (readResult.ok) expect(readResult.updatedCount).toBe(2);

    const afterRead = await getTrainerMessagesInbox(ctx, { referenceDate: fixedNow });
    expect(afterRead.conversations.find((c) => c.id === 'conv-102')?.unreadCount).toBe(0);

    const send1 = await sendTrainerMessage(
      ctx,
      {
        conversationId: 'conv-102',
        body: '  Target 160g protein daily.  ',
        clientTempId: 'temp-retry',
      },
      fixedNow
    );
    const send2 = await sendTrainerMessage(
      ctx,
      {
        conversationId: 'conv-102',
        body: 'Target 160g protein daily.',
        clientTempId: 'temp-retry',
      },
      fixedNow
    );
    expect(send1.ok && send2.ok).toBe(true);
    if (send1.ok && send2.ok) {
      expect(send1.message.id).toBe(send2.message.id);
      expect(send1.conversation.lastMessagePreview).toBe('Target 160g protein daily.');
    }
  });

  it('allows reading ended assignments but blocks sending new messages (FR-MSG-04)', async () => {
    const history = await getConversationMessages(ctx, 'conv-109', { referenceDate: fixedNow });
    expect(history?.messages.length).toBeGreaterThan(0);

    const sendEnded = await sendTrainerMessage(
      ctx,
      { conversationId: 'conv-109', body: 'Checking in again' },
      fixedNow
    );
    expect(sendEnded.ok).toBe(false);
    if (!sendEnded.ok) expect(sendEnded.reason).toBe('assignment_ended');
  });

  it('throws TrainerMessagesUnavailableError when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getTrainerMessagesInbox(ctx, { referenceDate: fixedNow })).rejects.toBeInstanceOf(
      TrainerMessagesUnavailableError
    );
  });
});
