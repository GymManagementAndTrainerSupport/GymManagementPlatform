import type {
  AssignmentMessagingStatus,
  ChatMessage,
  ConversationFilter,
  MessageSenderRole,
  RealtimeMessageEvent,
  SharedConversationSummary,
} from './messaging.types';

export const MESSAGE_LIMITS = {
  bodyMax: 2000,
  pageSize: 12,
} as const;

export function validateMessageBody(
  raw: string
): { ok: true; body: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a message before sending.' };
  }
  if (trimmed.length > MESSAGE_LIMITS.bodyMax) {
    return {
      ok: false,
      error: `Messages must be ${MESSAGE_LIMITS.bodyMax} characters or fewer.`,
    };
  }
  return { ok: true, body: trimmed };
}

/** Per SRS FR-MSG-04: new messages are allowed only while the assignment is active. */
export function canSendInConversation(conversation: {
  assignmentStatus: AssignmentMessagingStatus;
}): boolean {
  return conversation.assignmentStatus === 'ACTIVE';
}

export function sortSharedConversations<
  T extends {
    lastMessageAt: string | null;
    peer: { fullName: string };
  },
>(conversations: T[]): T[] {
  return [...conversations].sort((a, b) => {
    if (a.lastMessageAt && b.lastMessageAt) {
      const timeCmp = b.lastMessageAt.localeCompare(a.lastMessageAt);
      if (timeCmp !== 0) return timeCmp;
    } else if (a.lastMessageAt) {
      return -1;
    } else if (b.lastMessageAt) {
      return 1;
    }
    return a.peer.fullName.localeCompare(b.peer.fullName);
  });
}

export function filterSharedConversations(
  conversations: SharedConversationSummary[],
  query: string,
  filter: ConversationFilter = 'ALL'
): SharedConversationSummary[] {
  const normalized = query.trim().toLowerCase();
  return conversations.filter((conv) => {
    if (filter === 'UNREAD' && conv.unreadCount === 0) return false;
    if (!normalized) return true;
    return (
      conv.peer.fullName.toLowerCase().includes(normalized) ||
      (conv.peer.badgeLabel?.toLowerCase().includes(normalized) ?? false) ||
      conv.peer.branchName.toLowerCase().includes(normalized)
    );
  });
}

function preferAuthoritativeMessage(current: ChatMessage, candidate: ChatMessage): ChatMessage {
  if (current.deliveryStatus === 'SENDING' && candidate.deliveryStatus !== 'SENDING') {
    return candidate;
  }
  if (current.deliveryStatus === 'FAILED' && candidate.deliveryStatus !== 'FAILED') {
    return candidate;
  }
  if (!current.readAt && candidate.readAt) {
    return { ...current, ...candidate };
  }
  if (current.deliveryStatus === 'SENT' && candidate.deliveryStatus === 'READ') {
    return candidate;
  }
  return candidate.deliveryStatus === 'SENDING' ? current : candidate;
}

/**
 * Combines existing messages with paginated history, optimistic sends, or real-time events
 * without duplicates (deduping by both persistent `id` and `clientTempId`).
 */
export function mergeMessagesChronologically(
  existing: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] {
  const merged: ChatMessage[] = [];
  const indexById = new Map<string, number>();
  const indexByTempId = new Map<string, number>();

  const upsert = (msg: ChatMessage) => {
    const existingById = indexById.get(msg.id);
    if (existingById !== undefined) {
      merged[existingById] = preferAuthoritativeMessage(merged[existingById], msg);
      if (msg.clientTempId) indexByTempId.set(msg.clientTempId, existingById);
      return;
    }

    if (msg.clientTempId) {
      const existingByTemp = indexByTempId.get(msg.clientTempId);
      if (existingByTemp !== undefined) {
        const chosen = preferAuthoritativeMessage(merged[existingByTemp], msg);
        merged[existingByTemp] = chosen;
        indexById.set(chosen.id, existingByTemp);
        indexByTempId.set(msg.clientTempId, existingByTemp);
        return;
      }
    }

    const nextIdx = merged.length;
    merged.push(msg);
    indexById.set(msg.id, nextIdx);
    if (msg.clientTempId) indexByTempId.set(msg.clientTempId, nextIdx);
  };

  for (const item of existing) upsert(item);
  for (const item of incoming) upsert(item);

  return merged.sort((a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id));
}

/**
 * Applies a WebSocket/real-time message or read-receipt event to local UI state cleanly:
 * updates the target thread only, prevents duplicate inserts, and maintains unread counts
 * and latest message previews accurately for either `TRAINER` or `MEMBER` viewer roles.
 */
export function applyIncomingRealtimeEvent<
  TConv extends {
    id: string;
    unreadCount: number;
    lastMessagePreview: string | null;
    lastMessageAt: string | null;
    lastMessageSenderRole: MessageSenderRole | null;
  },
>(
  state: {
    conversations: TConv[];
    messagesByConversation: Record<string, ChatMessage[]>;
  },
  event: RealtimeMessageEvent,
  activeConversationId: string | null,
  viewerRole: MessageSenderRole = 'TRAINER',
  sortFn?: (items: TConv[]) => TConv[]
): {
  conversations: TConv[];
  messagesByConversation: Record<string, ChatMessage[]>;
} {
  if (event.type === 'message.read') {
    const existingThread = state.messagesByConversation[event.conversationId];
    const updatedThread = existingThread
      ? existingThread.map((msg) =>
          event.readerRole !== msg.senderRole && !msg.readAt
            ? { ...msg, deliveryStatus: 'READ' as const, readAt: event.readAt }
            : msg
        )
      : undefined;

    const updatedConversations = state.conversations.map((conv) =>
      conv.id === event.conversationId && event.readerRole === viewerRole
        ? { ...conv, unreadCount: 0 }
        : conv
    );

    return {
      conversations: updatedConversations,
      messagesByConversation: updatedThread
        ? { ...state.messagesByConversation, [event.conversationId]: updatedThread }
        : state.messagesByConversation,
    };
  }

  const msg = event.message;
  const currentThread = state.messagesByConversation[event.conversationId] ?? [];
  const alreadyPresent = currentThread.some(
    (item) => item.id === msg.id || (msg.clientTempId && item.clientTempId === msg.clientTempId)
  );
  const nextThread = mergeMessagesChronologically(currentThread, [msg]);
  const isActive = activeConversationId === event.conversationId;

  const mapped = state.conversations.map((conv) => {
    if (conv.id !== event.conversationId) return conv;
    const isIncomingFromCounterpart = msg.senderRole !== viewerRole;
    const shouldIncrementUnread =
      !alreadyPresent && isIncomingFromCounterpart && !isActive && !msg.readAt;
    return {
      ...conv,
      lastMessagePreview: msg.body,
      lastMessageAt: msg.sentAt,
      lastMessageSenderRole: msg.senderRole,
      unreadCount: isActive ? 0 : conv.unreadCount + (shouldIncrementUnread ? 1 : 0),
    };
  });

  return {
    conversations: sortFn ? sortFn(mapped) : mapped,
    messagesByConversation: {
      ...state.messagesByConversation,
      [event.conversationId]: nextThread,
    },
  };
}

const timeFmt = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const shortDateFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

const fullDayFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatMessageTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}

export function formatConversationTime(iso: string | null, referenceDate = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  const dayKey = iso.slice(0, 10);
  const todayKey = referenceDate.toISOString().slice(0, 10);
  if (dayKey === todayKey) return timeFmt.format(date);

  const yesterday = new Date(referenceDate);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (dayKey === yesterday.toISOString().slice(0, 10)) return 'Yesterday';

  return shortDateFmt.format(date);
}

export function formatDayLabel(iso: string, referenceDate = new Date()): string {
  const dayKey = iso.slice(0, 10);
  const todayKey = referenceDate.toISOString().slice(0, 10);
  if (dayKey === todayKey) return 'Today';

  const yesterday = new Date(referenceDate);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (dayKey === yesterday.toISOString().slice(0, 10)) return 'Yesterday';

  return fullDayFmt.format(new Date(iso));
}
