export type MessageSenderRole = 'TRAINER' | 'MEMBER';

export type MessageDeliveryStatus = 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

export type AssignmentMessagingStatus = 'ACTIVE' | 'ENDED';

export type RealtimeConnectionStatus =
  | 'mock_offline'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export type ConversationFilter = 'ALL' | 'UNREAD';

export interface ChatMessage {
  id: string;
  clientTempId?: string;
  conversationId: string;
  senderId: string;
  senderRole: MessageSenderRole;
  body: string;
  sentAt: string;
  readAt: string | null;
  deliveryStatus: MessageDeliveryStatus;
  failureReason?: string | null;
}

export interface MessagesPageResult {
  conversationId: string;
  messages: ChatMessage[];
  hasMoreOlder: boolean;
  nextBeforeId: string | null;
  totalCount: number;
}

export interface SendMessageInput {
  conversationId: string;
  body: string;
  clientTempId?: string;
}

export type RealtimeMessageEvent =
  | {
      type: 'message.created';
      conversationId: string;
      message: ChatMessage;
    }
  | {
      type: 'message.read';
      conversationId: string;
      readerRole: MessageSenderRole;
      readAt: string;
    };

/**
 * Role-agnostic representation of the opposite participant shown in a conversation list
 * or thread header (a member when viewed by a trainer; an assigned trainer when viewed by a member).
 */
export interface SharedConversationPeer {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  badgeLabel: string | null;
  branchName: string;
  detailLine: string | null;
}

export interface SharedConversationSummary {
  id: string;
  assignmentId: string;
  assignmentStatus: AssignmentMessagingStatus;
  peer: SharedConversationPeer;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  lastMessageSenderRole: MessageSenderRole | null;
  unreadCount: number;
}
