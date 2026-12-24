import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  canSendInConversation,
  MESSAGE_LIMITS,
  sortConversations,
  validateMessageBody,
} from '../lib/messages-rules';
import { buildConversationSummary, mockMessagesStore } from '../mocks/trainer-messages.mock';
import type {
  ChatMessage,
  ConversationSummary,
  MessagesInboxData,
  MessagesPageResult,
  MessagesTrainerContext,
  SendMessageInput,
} from '../types/trainer-messages.types';

// Trainer Messages data-access layer.
//
// TODO(api): gym_services (src/modules/messaging/messaging.service.ts is an empty stub) and
// src/shared/lib/api-client.ts have no REST endpoints or WebSocket gateway for trainer-member
// messaging yet (no OpenAPI contract). Expected contracts per SRS FR-MSG-01..05:
//   GET  /trainer/conversations
//        -> ConversationSummary[] (one per assignment, scoped to signed-in trainer & active gym)
//   GET  /trainer/conversations/{id}/messages?beforeId={id}&limit=12
//        -> MessagesPageResult (paginated history, oldest-to-newest chunk)
//   POST /trainer/conversations/{id}/messages
//        -> { body: string; clientTempId?: string } -> ChatMessage (only if assignment ACTIVE)
//   POST /trainer/conversations/{id}/read
//        -> { readAt: string } (marks incoming member messages as read, FR-MSG-03)
//   WS   wss://.../messaging (events: `message.created`, `message.read`)
//
// Development sample data is strictly isolated and never used as a silent fallback when mocks
// are disabled.

export class TrainerMessagesUnavailableError extends Error {
  constructor(
    message = 'Trainer Messaging is not connected to a live backend API or WebSocket gateway yet.'
  ) {
    super(message);
    this.name = 'TrainerMessagesUnavailableError';
  }
}

export type SendMessageResult =
  | { ok: true; message: ChatMessage; conversation: ConversationSummary }
  | {
      ok: false;
      reason: 'invalid' | 'not_found' | 'assignment_ended';
      error: string;
    };

export type MarkReadResult =
  | { ok: true; conversationId: string; readAt: string; updatedCount: number }
  | { ok: false; reason: 'not_found' };

function requireMocks() {
  if (!isMockDataEnabled()) {
    throw new TrainerMessagesUnavailableError();
  }
}

const isOwnConversation =
  (ctx: MessagesTrainerContext) => (conv: { trainerId: string; gymId: string }) =>
    conv.trainerId === ctx.trainerId && conv.gymId === (ctx.gymId ?? 'mock-gym-a');

function getAuthorizedConversations(
  ctx: MessagesTrainerContext,
  referenceDate: Date = new Date()
) {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const store = mockMessagesStore(ctx.trainerId, gymId, referenceDate);
  const owned = store.conversations.filter(isOwnConversation(ctx));
  return { gymId, store, owned };
}

export async function getTrainerMessagesInbox(
  ctx: MessagesTrainerContext,
  options: {
    initialConversationId?: string | null;
    initialMemberId?: string | null;
    referenceDate?: Date;
  } = {}
): Promise<MessagesInboxData> {
  requireMocks();
  const referenceDate = options.referenceDate ?? new Date();
  const { gymId, store, owned } = getAuthorizedConversations(ctx, referenceDate);

  const conversations = sortConversations(
    owned.map((conv) => buildConversationSummary(conv, store.messages))
  );

  let selected = options.initialConversationId
    ? conversations.find((c) => c.id === options.initialConversationId) ?? null
    : null;
  if (!selected && options.initialMemberId) {
    selected = conversations.find((c) => c.member.id === options.initialMemberId) ?? null;
  }

  let initialThread: MessagesPageResult | null = null;
  if (selected) {
    // Opening a conversation via deep-link also marks its unread member messages as read (FR-MSG-03).
    await markConversationRead(ctx, selected.id, referenceDate);
    initialThread = await getConversationMessages(ctx, selected.id, {
      limit: MESSAGE_LIMITS.pageSize,
      referenceDate,
    });
    const refreshedConv = buildConversationSummary(
      owned.find((c) => c.id === selected!.id)!,
      store.messages
    );
    const idx = conversations.findIndex((c) => c.id === selected!.id);
    if (idx !== -1) conversations[idx] = refreshedConv;
  }

  return {
    trainerId: ctx.trainerId,
    gymId,
    conversations: structuredClone(conversations),
    initialThread: structuredClone(initialThread),
    source: 'mock',
  };
}

export async function getConversationMessages(
  ctx: MessagesTrainerContext,
  conversationId: string,
  options: {
    beforeId?: string | null;
    limit?: number;
    referenceDate?: Date;
  } = {}
): Promise<MessagesPageResult | null> {
  requireMocks();
  const referenceDate = options.referenceDate ?? new Date();
  const limit = Math.max(1, Math.min(50, options.limit ?? MESSAGE_LIMITS.pageSize));
  const { store, owned } = getAuthorizedConversations(ctx, referenceDate);

  const target = owned.find((c) => c.id === conversationId);
  if (!target) return null;

  const sorted = store.messages
    .filter((m) => m.conversationId === target.id)
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id));

  let endIndex = sorted.length;
  if (options.beforeId) {
    const cursorIndex = sorted.findIndex((m) => m.id === options.beforeId);
    if (cursorIndex >= 0) {
      endIndex = cursorIndex;
    }
  }

  const startIndex = Math.max(0, endIndex - limit);
  const slice = sorted.slice(startIndex, endIndex);

  return {
    conversationId: target.id,
    messages: structuredClone(slice),
    hasMoreOlder: startIndex > 0,
    nextBeforeId: startIndex > 0 && slice[0] ? slice[0].id : null,
    totalCount: sorted.length,
  };
}

export async function sendTrainerMessage(
  ctx: MessagesTrainerContext,
  input: SendMessageInput,
  referenceDate: Date = new Date()
): Promise<SendMessageResult> {
  requireMocks();
  const { store, owned } = getAuthorizedConversations(ctx, referenceDate);
  const target = owned.find((c) => c.id === input.conversationId);
  if (!target) {
    return {
      ok: false,
      reason: 'not_found',
      error: 'This conversation is unavailable or not assigned to you.',
    };
  }

  if (!canSendInConversation(target)) {
    return {
      ok: false,
      reason: 'assignment_ended',
      error: 'This coaching assignment has ended. Conversation history remains readable, but new messages cannot be sent.',
    };
  }

  const validation = validateMessageBody(input.body);
  if (!validation.ok) {
    return { ok: false, reason: 'invalid', error: validation.error };
  }

  // Deduplicate if the same clientTempId already persisted on a retry.
  if (input.clientTempId) {
    const existing = store.messages.find(
      (m) => m.conversationId === target.id && m.clientTempId === input.clientTempId
    );
    if (existing) {
      return {
        ok: true,
        message: structuredClone(existing),
        conversation: structuredClone(buildConversationSummary(target, store.messages)),
      };
    }
  }

  const sentAt = new Date().toISOString();
  const created: ChatMessage = {
    id: `msg-${String(store.seq++).padStart(4, '0')}`,
    clientTempId: input.clientTempId,
    conversationId: target.id,
    senderId: ctx.trainerId,
    senderRole: 'TRAINER',
    body: validation.body,
    sentAt,
    readAt: null,
    deliveryStatus: 'SENT',
  };

  store.messages.push(created);

  return {
    ok: true,
    message: structuredClone(created),
    conversation: structuredClone(buildConversationSummary(target, store.messages)),
  };
}

export async function markConversationRead(
  ctx: MessagesTrainerContext,
  conversationId: string,
  referenceDate: Date = new Date()
): Promise<MarkReadResult> {
  requireMocks();
  const { store, owned } = getAuthorizedConversations(ctx, referenceDate);
  const target = owned.find((c) => c.id === conversationId);
  if (!target) return { ok: false, reason: 'not_found' };

  const readAt = new Date().toISOString();
  let updatedCount = 0;

  for (const msg of store.messages) {
    if (msg.conversationId === target.id && msg.senderRole === 'MEMBER' && !msg.readAt) {
      msg.readAt = readAt;
      msg.deliveryStatus = 'READ';
      updatedCount += 1;
    }
  }

  return { ok: true, conversationId: target.id, readAt, updatedCount };
}
