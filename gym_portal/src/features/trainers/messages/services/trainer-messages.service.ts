import { isMockDataEnabled } from '@/shared/lib/mock-data';
import {
  canSendInConversation,
  MESSAGE_LIMITS,
  sortConversations,
  sortMemberConversations,
  validateMessageBody,
} from '../lib/messages-rules';
import {
  buildConversationSummary,
  buildMemberConversationSummary,
  mockMessagesStore,
  type StoredConversation,
} from '../mocks/trainer-messages.mock';
import type {
  ChatMessage,
  ConversationSummary,
  MemberConversationSummary,
  MemberMessagesInboxData,
  MessageSenderRole,
  MessagesInboxData,
  MessagesMemberContext,
  MessagesPageResult,
  MessagesTrainerContext,
  SendMessageInput,
} from '../types/trainer-messages.types';

// Unified Trainer–Member Messaging data-access layer.
//
// TODO(api): gym_services (src/modules/messaging/messaging.service.ts is an empty stub) and
// src/shared/lib/api-client.ts have no REST endpoints or WebSocket gateway for trainer-member
// messaging yet (no OpenAPI contract). Expected contracts per SRS FR-MSG-01..05:
//   GET  /trainer/conversations  | GET /member/conversations
//   GET  /conversations/{id}/messages?beforeId={id}&limit=12
//   POST /conversations/{id}/messages  -> { body: string; clientTempId?: string }
//   POST /conversations/{id}/read      -> { readAt: string }
//   WS   wss://.../messaging (events: `message.created`, `message.read`)
//
// Development sample data is strictly isolated and never used as a silent fallback when mocks
// are disabled.

export class TrainerMessagesUnavailableError extends Error {
  constructor(
    message = 'Messaging is not connected to a live backend API or WebSocket gateway yet.'
  ) {
    super(message);
    this.name = 'TrainerMessagesUnavailableError';
  }
}

export const MemberMessagesUnavailableError = TrainerMessagesUnavailableError;

export type SendMessageResult =
  | { ok: true; message: ChatMessage; conversation: ConversationSummary }
  | {
      ok: false;
      reason: 'invalid' | 'not_found' | 'assignment_ended';
      error: string;
    };

export type SendMemberMessageResult =
  | { ok: true; message: ChatMessage; conversation: MemberConversationSummary }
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

function getTrainerOwnedStore(
  ctx: MessagesTrainerContext,
  referenceDate: Date = new Date()
) {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const store = mockMessagesStore(ctx.trainerId, gymId, referenceDate);
  const owned = store.conversations.filter(
    (conv) => conv.trainerId === ctx.trainerId && conv.gymId === gymId
  );
  return { gymId, store, owned };
}

function getMemberOwnedStore(
  ctx: MessagesMemberContext,
  referenceDate: Date = new Date()
) {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  // Share the primary gym store so member & trainer interactions stay coherent in dev sessions.
  const store = mockMessagesStore('demo-user-trainer', gymId, referenceDate);
  const owned = store.conversations.filter(
    (conv) => conv.member.id === ctx.memberId && conv.gymId === gymId
  );
  return { gymId, store, owned };
}

function sliceConversationMessages(
  messages: ChatMessage[],
  target: StoredConversation,
  beforeId?: string | null,
  limitRaw?: number
): MessagesPageResult {
  const limit = Math.max(1, Math.min(50, limitRaw ?? MESSAGE_LIMITS.pageSize));
  const sorted = messages
    .filter((m) => m.conversationId === target.id)
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id));

  let endIndex = sorted.length;
  if (beforeId) {
    const cursorIndex = sorted.findIndex((m) => m.id === beforeId);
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

function markMessagesReadInStore(
  allMessages: ChatMessage[],
  conversationId: string,
  viewerRole: MessageSenderRole
): { readAt: string; updatedCount: number } {
  const readAt = new Date().toISOString();
  let updatedCount = 0;

  for (const msg of allMessages) {
    if (msg.conversationId === conversationId && msg.senderRole !== viewerRole && !msg.readAt) {
      msg.readAt = readAt;
      msg.deliveryStatus = 'READ';
      updatedCount += 1;
    }
  }

  return { readAt, updatedCount };
}

function persistMessageInStore(args: {
  store: { messages: ChatMessage[]; seq: number };
  target: StoredConversation;
  senderId: string;
  senderRole: MessageSenderRole;
  input: SendMessageInput;
}):
  | { ok: true; message: ChatMessage }
  | { ok: false; reason: 'invalid' | 'assignment_ended'; error: string } {
  if (!canSendInConversation(args.target)) {
    return {
      ok: false,
      reason: 'assignment_ended',
      error:
        'This coaching assignment has ended. Conversation history remains readable, but new messages cannot be sent.',
    };
  }

  const validation = validateMessageBody(args.input.body);
  if (!validation.ok) {
    return { ok: false, reason: 'invalid', error: validation.error };
  }

  if (args.input.clientTempId) {
    const existing = args.store.messages.find(
      (m) =>
        m.conversationId === args.target.id && m.clientTempId === args.input.clientTempId
    );
    if (existing) {
      return { ok: true, message: existing };
    }
  }

  const created: ChatMessage = {
    id: `msg-${String(args.store.seq++).padStart(4, '0')}`,
    clientTempId: args.input.clientTempId,
    conversationId: args.target.id,
    senderId: args.senderId,
    senderRole: args.senderRole,
    body: validation.body,
    sentAt: new Date().toISOString(),
    readAt: null,
    deliveryStatus: 'SENT',
  };

  args.store.messages.push(created);
  return { ok: true, message: created };
}

// ---------- Trainer Role Entry Points ----------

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
  const { gymId, store, owned } = getTrainerOwnedStore(ctx, referenceDate);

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
  const { store, owned } = getTrainerOwnedStore(ctx, referenceDate);

  const target = owned.find((c) => c.id === conversationId);
  if (!target) return null;

  return sliceConversationMessages(store.messages, target, options.beforeId, options.limit);
}

export async function sendTrainerMessage(
  ctx: MessagesTrainerContext,
  input: SendMessageInput,
  referenceDate: Date = new Date()
): Promise<SendMessageResult> {
  requireMocks();
  const { store, owned } = getTrainerOwnedStore(ctx, referenceDate);
  const target = owned.find((c) => c.id === input.conversationId);
  if (!target) {
    return {
      ok: false,
      reason: 'not_found',
      error: 'This conversation is unavailable or not assigned to you.',
    };
  }

  const persisted = persistMessageInStore({
    store,
    target,
    senderId: ctx.trainerId,
    senderRole: 'TRAINER',
    input,
  });

  if (!persisted.ok) {
    return persisted;
  }

  return {
    ok: true,
    message: structuredClone(persisted.message),
    conversation: structuredClone(buildConversationSummary(target, store.messages)),
  };
}

export async function markConversationRead(
  ctx: MessagesTrainerContext,
  conversationId: string,
  referenceDate: Date = new Date()
): Promise<MarkReadResult> {
  requireMocks();
  const { store, owned } = getTrainerOwnedStore(ctx, referenceDate);
  const target = owned.find((c) => c.id === conversationId);
  if (!target) return { ok: false, reason: 'not_found' };

  const { readAt, updatedCount } = markMessagesReadInStore(
    store.messages,
    target.id,
    'TRAINER'
  );
  return { ok: true, conversationId: target.id, readAt, updatedCount };
}

// ---------- Member Role Entry Points (Reusing unified store & rules) ----------

export async function getMemberMessagesInbox(
  ctx: MessagesMemberContext,
  options: {
    initialConversationId?: string | null;
    initialTrainerId?: string | null;
    referenceDate?: Date;
  } = {}
): Promise<MemberMessagesInboxData> {
  requireMocks();
  const referenceDate = options.referenceDate ?? new Date();
  const { gymId, store, owned } = getMemberOwnedStore(ctx, referenceDate);

  const conversations = sortMemberConversations(
    owned.map((conv) => buildMemberConversationSummary(conv, store.messages))
  );

  let selected = options.initialConversationId
    ? conversations.find((c) => c.id === options.initialConversationId) ?? null
    : null;
  if (!selected && options.initialTrainerId) {
    selected = conversations.find((c) => c.trainerId === options.initialTrainerId) ?? null;
  }

  let initialThread: MessagesPageResult | null = null;
  if (selected) {
    await markMemberConversationRead(ctx, selected.id, referenceDate);
    initialThread = await getMemberConversationMessages(ctx, selected.id, {
      limit: MESSAGE_LIMITS.pageSize,
      referenceDate,
    });
    const refreshedConv = buildMemberConversationSummary(
      owned.find((c) => c.id === selected!.id)!,
      store.messages
    );
    const idx = conversations.findIndex((c) => c.id === selected!.id);
    if (idx !== -1) conversations[idx] = refreshedConv;
  }

  return {
    memberId: ctx.memberId,
    gymId,
    conversations: structuredClone(conversations),
    initialThread: structuredClone(initialThread),
    source: 'mock',
  };
}

export async function getMemberConversationMessages(
  ctx: MessagesMemberContext,
  conversationId: string,
  options: {
    beforeId?: string | null;
    limit?: number;
    referenceDate?: Date;
  } = {}
): Promise<MessagesPageResult | null> {
  requireMocks();
  const referenceDate = options.referenceDate ?? new Date();
  const { store, owned } = getMemberOwnedStore(ctx, referenceDate);

  const target = owned.find((c) => c.id === conversationId);
  if (!target) return null;

  return sliceConversationMessages(store.messages, target, options.beforeId, options.limit);
}

export async function sendMemberMessage(
  ctx: MessagesMemberContext,
  input: SendMessageInput,
  referenceDate: Date = new Date()
): Promise<SendMemberMessageResult> {
  requireMocks();
  const { store, owned } = getMemberOwnedStore(ctx, referenceDate);
  const target = owned.find((c) => c.id === input.conversationId);
  if (!target) {
    return {
      ok: false,
      reason: 'not_found',
      error: 'This conversation is unavailable or not assigned to you.',
    };
  }

  const persisted = persistMessageInStore({
    store,
    target,
    senderId: ctx.memberId,
    senderRole: 'MEMBER',
    input,
  });

  if (!persisted.ok) {
    return persisted;
  }

  return {
    ok: true,
    message: structuredClone(persisted.message),
    conversation: structuredClone(buildMemberConversationSummary(target, store.messages)),
  };
}

export async function markMemberConversationRead(
  ctx: MessagesMemberContext,
  conversationId: string,
  referenceDate: Date = new Date()
): Promise<MarkReadResult> {
  requireMocks();
  const { store, owned } = getMemberOwnedStore(ctx, referenceDate);
  const target = owned.find((c) => c.id === conversationId);
  if (!target) return { ok: false, reason: 'not_found' };

  const { readAt, updatedCount } = markMessagesReadInStore(
    store.messages,
    target.id,
    'MEMBER'
  );
  return { ok: true, conversationId: target.id, readAt, updatedCount };
}
