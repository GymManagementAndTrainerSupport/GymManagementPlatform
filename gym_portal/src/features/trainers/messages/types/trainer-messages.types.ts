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

export interface ConversationMemberProfile {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  memberCode: string;
  branchName: string;
  fitnessGoal: string | null;
  activePlanTitle: string | null;
}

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

export interface ConversationSummary {
  id: string;
  trainerId: string;
  gymId: string;
  assignmentId: string;
  assignmentStatus: AssignmentMessagingStatus;
  member: ConversationMemberProfile;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  lastMessageSenderRole: MessageSenderRole | null;
  unreadCount: number;
}

export interface MessagesPageResult {
  conversationId: string;
  messages: ChatMessage[];
  hasMoreOlder: boolean;
  nextBeforeId: string | null;
  totalCount: number;
}

export interface MessagesInboxData {
  trainerId: string;
  gymId: string;
  conversations: ConversationSummary[];
  initialThread: MessagesPageResult | null;
  source: 'mock' | 'api';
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

export type MessagesTrainerContext = {
  trainerId: string;
  gymId?: string;
};
