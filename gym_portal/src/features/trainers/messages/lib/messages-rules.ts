import {
  applyIncomingRealtimeEvent,
  canSendInConversation,
  formatConversationTime,
  formatDayLabel,
  formatMessageTime,
  mergeMessagesChronologically,
  MESSAGE_LIMITS,
  validateMessageBody,
} from '@/shared/utils/messages-rules';
import type {
  ChatMessage,
  ConversationFilter,
  ConversationSummary,
  MemberConversationSummary,
  RealtimeMessageEvent,
  SharedConversationSummary,
} from '../types/trainer-messages.types';

export {
  canSendInConversation,
  formatConversationTime,
  formatDayLabel,
  formatMessageTime,
  mergeMessagesChronologically,
  MESSAGE_LIMITS,
  validateMessageBody,
};

export function toSharedTrainerConversation(conv: ConversationSummary): SharedConversationSummary {
  const details = [
    conv.member.fitnessGoal ? `Goal: ${conv.member.fitnessGoal}` : null,
    conv.member.activePlanTitle,
  ].filter(Boolean);

  return {
    id: conv.id,
    assignmentId: conv.assignmentId,
    assignmentStatus: conv.assignmentStatus,
    peer: {
      id: conv.member.id,
      fullName: conv.member.fullName,
      initials: conv.member.initials,
      avatarUrl: conv.member.avatarUrl,
      badgeLabel: conv.member.memberCode,
      branchName: conv.member.branchName,
      detailLine: details.length > 0 ? details.join(' · ') : null,
    },
    lastMessagePreview: conv.lastMessagePreview,
    lastMessageAt: conv.lastMessageAt,
    lastMessageSenderRole: conv.lastMessageSenderRole,
    unreadCount: conv.unreadCount,
  };
}

export function toSharedMemberConversation(
  conv: MemberConversationSummary
): SharedConversationSummary {
  return {
    id: conv.id,
    assignmentId: conv.assignmentId,
    assignmentStatus: conv.assignmentStatus,
    peer: {
      id: conv.trainer.id,
      fullName: conv.trainer.fullName,
      initials: conv.trainer.initials,
      avatarUrl: conv.trainer.avatarUrl,
      badgeLabel: null,
      branchName: conv.trainer.branchName,
      detailLine: conv.trainer.specialty,
    },
    lastMessagePreview: conv.lastMessagePreview,
    lastMessageAt: conv.lastMessageAt,
    lastMessageSenderRole: conv.lastMessageSenderRole,
    unreadCount: conv.unreadCount,
  };
}

export function sortConversations(conversations: ConversationSummary[]): ConversationSummary[] {
  return [...conversations].sort((a, b) => {
    if (a.lastMessageAt && b.lastMessageAt) {
      const timeCmp = b.lastMessageAt.localeCompare(a.lastMessageAt);
      if (timeCmp !== 0) return timeCmp;
    } else if (a.lastMessageAt) {
      return -1;
    } else if (b.lastMessageAt) {
      return 1;
    }
    return a.member.fullName.localeCompare(b.member.fullName);
  });
}

export function sortMemberConversations(
  conversations: MemberConversationSummary[]
): MemberConversationSummary[] {
  return [...conversations].sort((a, b) => {
    if (a.lastMessageAt && b.lastMessageAt) {
      const timeCmp = b.lastMessageAt.localeCompare(a.lastMessageAt);
      if (timeCmp !== 0) return timeCmp;
    } else if (a.lastMessageAt) {
      return -1;
    } else if (b.lastMessageAt) {
      return 1;
    }
    return a.trainer.fullName.localeCompare(b.trainer.fullName);
  });
}

export function filterConversations(
  conversations: ConversationSummary[],
  query: string,
  filter: ConversationFilter = 'ALL'
): ConversationSummary[] {
  const normalized = query.trim().toLowerCase();
  return conversations.filter((conv) => {
    if (filter === 'UNREAD' && conv.unreadCount === 0) return false;
    if (!normalized) return true;
    return (
      conv.member.fullName.toLowerCase().includes(normalized) ||
      conv.member.memberCode.toLowerCase().includes(normalized) ||
      conv.member.branchName.toLowerCase().includes(normalized)
    );
  });
}

export function applyIncomingMessageEvent(
  state: {
    conversations: ConversationSummary[];
    messagesByConversation: Record<string, ChatMessage[]>;
  },
  event: RealtimeMessageEvent,
  activeConversationId: string | null
): {
  conversations: ConversationSummary[];
  messagesByConversation: Record<string, ChatMessage[]>;
} {
  return applyIncomingRealtimeEvent(
    state,
    event,
    activeConversationId,
    'TRAINER',
    sortConversations
  );
}
