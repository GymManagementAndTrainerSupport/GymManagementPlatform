import type {
  AssignmentMessagingStatus,
  ChatMessage,
  ConversationFilter,
  MessageDeliveryStatus,
  MessageSenderRole,
  MessagesPageResult,
  RealtimeConnectionStatus,
  RealtimeMessageEvent,
  SendMessageInput,
  SharedConversationPeer,
  SharedConversationSummary,
} from '@/shared/utils/messaging.types';

export type {
  AssignmentMessagingStatus,
  ChatMessage,
  ConversationFilter,
  MessageDeliveryStatus,
  MessageSenderRole,
  MessagesPageResult,
  RealtimeConnectionStatus,
  RealtimeMessageEvent,
  SendMessageInput,
  SharedConversationPeer,
  SharedConversationSummary,
};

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

export interface ConversationTrainerProfile {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
  specialty: string;
  branchName: string;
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

export interface MemberConversationSummary {
  id: string;
  trainerId: string;
  memberId: string;
  gymId: string;
  assignmentId: string;
  assignmentStatus: AssignmentMessagingStatus;
  trainer: ConversationTrainerProfile;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  lastMessageSenderRole: MessageSenderRole | null;
  unreadCount: number;
}

export interface MessagesInboxData {
  trainerId: string;
  gymId: string;
  conversations: ConversationSummary[];
  initialThread: MessagesPageResult | null;
  source: 'mock' | 'api';
}

export interface MemberMessagesInboxData {
  memberId: string;
  gymId: string;
  conversations: MemberConversationSummary[];
  initialThread: MessagesPageResult | null;
  source: 'mock' | 'api';
}

export type MessagesTrainerContext = {
  trainerId: string;
  gymId?: string;
};

export type MessagesMemberContext = {
  memberId: string;
  gymId?: string;
};
