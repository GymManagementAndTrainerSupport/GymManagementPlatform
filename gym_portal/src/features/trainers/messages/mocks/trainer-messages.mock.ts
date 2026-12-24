// ⚠️ DEVELOPMENT SAMPLE DATA — sample trainer-member conversations stored in memory for
// local development while gym_services messaging endpoints and WebSocket gateway are not yet
// implemented. Out-of-scope records (`conv-901`, `conv-902`) exist on purpose so the service
// enforces strict participant, trainer, and gym isolation (FR-MSG-05).
import type {
  AssignmentMessagingStatus,
  ChatMessage,
  ConversationMemberProfile,
  ConversationSummary,
} from '../types/trainer-messages.types';

export type StoredConversation = {
  id: string;
  trainerId: string;
  gymId: string;
  assignmentId: string;
  assignmentStatus: AssignmentMessagingStatus;
  member: ConversationMemberProfile;
};

type MessagesStore = {
  conversations: StoredConversation[];
  messages: ChatMessage[];
  seq: number;
};

function isoAt(base: Date, daysOffset: number, hours: number, minutes: number): string {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + daysOffset);
  d.setUTCHours(hours, minutes, 0, 0);
  return d.toISOString();
}

function buildSeedStore(
  trainerId: string,
  gymId: string,
  referenceDate: Date
): MessagesStore {
  const conversations: StoredConversation[] = [
    {
      id: 'conv-101',
      trainerId,
      gymId,
      assignmentId: 'asgn-101',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-101',
        fullName: 'Selamawit Bekele',
        initials: 'SB',
        avatarUrl: null,
        memberCode: 'SGA-4821',
        branchName: 'Bole Main Branch',
        fitnessGoal: 'Build strength',
        activePlanTitle: 'Upper/Lower Strength Split',
      },
    },
    {
      id: 'conv-102',
      trainerId,
      gymId,
      assignmentId: 'asgn-102',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-102',
        fullName: 'Dawit Tesfaye',
        initials: 'DT',
        avatarUrl: null,
        memberCode: 'SGA-1937',
        branchName: 'Bole Main Branch',
        fitnessGoal: 'Gain muscle',
        activePlanTitle: 'Lean Hypertrophy 4-Day',
      },
    },
    {
      id: 'conv-105',
      trainerId,
      gymId,
      assignmentId: 'asgn-105',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-105',
        fullName: 'Ruth Alemayehu',
        initials: 'RA',
        avatarUrl: null,
        memberCode: 'SGA-7742',
        branchName: 'Kazanchis Branch',
        fitnessGoal: 'Mobility & recovery',
        activePlanTitle: 'Athletic Mobility & Core',
      },
    },
    {
      id: 'conv-106',
      trainerId,
      gymId,
      assignmentId: 'asgn-106',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-106',
        fullName: 'Natnael Kebede',
        initials: 'NK',
        avatarUrl: null,
        memberCode: 'SGA-3058',
        branchName: 'Bole Main Branch',
        fitnessGoal: 'Build strength',
        activePlanTitle: '5x5 Compound Progression',
      },
    },
    {
      id: 'conv-103',
      trainerId,
      gymId,
      assignmentId: 'asgn-103',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-103',
        fullName: 'Hanna Girma',
        initials: 'HG',
        avatarUrl: null,
        memberCode: 'SGA-6604',
        branchName: 'Kazanchis Branch',
        fitnessGoal: 'Improve endurance',
        activePlanTitle: 'Functional Conditioning',
      },
    },
    {
      id: 'conv-104',
      trainerId,
      gymId,
      assignmentId: 'asgn-104',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-104',
        fullName: 'Biniyam Tadesse',
        initials: 'BT',
        avatarUrl: null,
        memberCode: 'SGA-2215',
        branchName: 'Bole Main Branch',
        fitnessGoal: null,
        activePlanTitle: 'Full-Body Foundation',
      },
    },
    {
      // Ended assignment per SRS FR-MSG-04: history stays readable, sending disabled.
      id: 'conv-109',
      trainerId,
      gymId,
      assignmentId: 'asgn-109-ended',
      assignmentStatus: 'ENDED',
      member: {
        id: 'mem-109',
        fullName: 'Abebe Mekonnen',
        initials: 'AM',
        avatarUrl: null,
        memberCode: 'SGA-1109',
        branchName: 'Bole Main Branch',
        fitnessGoal: 'General fitness',
        activePlanTitle: null,
      },
    },
    // Out-of-scope isolation records (other trainer & other gym).
    {
      id: 'conv-901',
      trainerId: 'demo-user-other-trainer',
      gymId,
      assignmentId: 'asgn-901',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-901',
        fullName: 'Sample Other Trainer Client',
        initials: 'SO',
        avatarUrl: null,
        memberCode: 'SGA-0001',
        branchName: 'Bole Main Branch',
        fitnessGoal: null,
        activePlanTitle: null,
      },
    },
    {
      id: 'conv-902',
      trainerId,
      gymId: 'mock-gym-b',
      assignmentId: 'asgn-902',
      assignmentStatus: 'ACTIVE',
      member: {
        id: 'mem-902',
        fullName: 'Sample Other Gym Member',
        initials: 'SG',
        avatarUrl: null,
        memberCode: 'SGB-0002',
        branchName: 'Piassa Branch',
        fitnessGoal: null,
        activePlanTitle: null,
      },
    },
  ];

  let msgIdx = 1;
  const msg = (
    conversationId: string,
    senderRole: 'TRAINER' | 'MEMBER',
    senderId: string,
    body: string,
    daysOffset: number,
    hours: number,
    minutes: number,
    read = true
  ): ChatMessage => {
    const sentAt = isoAt(referenceDate, daysOffset, hours, minutes);
    return {
      id: `msg-${String(msgIdx++).padStart(4, '0')}`,
      conversationId,
      senderId,
      senderRole,
      body,
      sentAt,
      readAt: read ? sentAt : null,
      deliveryStatus: read ? 'READ' : 'DELIVERED',
    };
  };

  // Multi-page coaching thread with Selamawit Bekele (18 messages -> supports loading older pages).
  const selamawitMessages: ChatMessage[] = [
    msg('conv-101', 'TRAINER', trainerId, 'Welcome to the Upper/Lower Strength Split! Let me know how day 1 feels.', -12, 8, 15),
    msg('conv-101', 'MEMBER', 'mem-101', 'Finished day 1 at Bole Main. Squats felt solid, kept 2 reps in reserve.', -12, 18, 5),
    msg('conv-101', 'TRAINER', trainerId, 'Great discipline stopping at RIR 2. How did your lower back feel afterward?', -12, 18, 20),
    msg('conv-101', 'MEMBER', 'mem-101', 'Completely fine, the goblet warm-up helped a lot.', -11, 7, 40),
    msg('conv-101', 'TRAINER', trainerId, 'Upper body day today: focus on full scapular control on seated cable rows.', -9, 9, 0),
    msg('conv-101', 'MEMBER', 'mem-101', 'Got 3x10 at 45kg smoothly. Should I add 2.5kg next week?', -9, 17, 12),
    msg('conv-101', 'TRAINER', trainerId, 'Yes, bump to 47.5kg next week and keep the pause at your torso.', -9, 17, 30),
    msg('conv-101', 'MEMBER', 'mem-101', 'Will do! Also booked Thursday morning with you.', -7, 12, 10),
    msg('conv-101', 'TRAINER', trainerId, 'Confirmed on my schedule for 09:00 AM.', -7, 12, 24),
    msg('conv-101', 'MEMBER', 'mem-101', 'Quick question: if the squat rack is busy on Friday, can I use the hack squat?', -5, 16, 45),
    msg('conv-101', 'TRAINER', trainerId, 'Yes, match the 4x8 rep target and keep the 3-second eccentric tempo.', -5, 17, 2),
    msg('conv-101', 'MEMBER', 'mem-101', 'Done—quads were burning by set 3!', -4, 19, 15),
    msg('conv-101', 'TRAINER', trainerId, 'Logged your progression note. Expect a slight weight increase in week 5.', -3, 10, 5),
    msg('conv-101', 'MEMBER', 'mem-101', 'Sounds good. My shoulder mobility has noticeably improved too.', -2, 14, 20),
    msg('conv-101', 'TRAINER', trainerId, 'Awesome progress. Keep hitting the thoracic openers before pressing.', -2, 14, 48),
    msg('conv-101', 'MEMBER', 'mem-101', 'Coach, finished today’s Bulgarian split squats without knee wobble.', -1, 17, 35),
    msg('conv-101', 'TRAINER', trainerId, 'Strong control! Keep that stance width noted for Saturday.', -1, 18, 2),
    msg('conv-101', 'MEMBER', 'mem-101', 'Will do! See you Thursday at 9:00.', 0, 8, 12),
  ];

  // Unread conversation with Dawit Tesfaye (2 unread member messages).
  const dawitMessages: ChatMessage[] = [
    msg('conv-102', 'TRAINER', trainerId, 'Morning Dawit—how did the 4-day hypertrophy split feel this week?', -2, 8, 30),
    msg('conv-102', 'MEMBER', 'mem-102', 'Chest and back sessions went great. Forearm felt a little tight on straight-bar curls.', -2, 16, 40),
    msg('conv-102', 'TRAINER', trainerId, 'Switch straight-bar curls to EZ-bar or neutral hammer curls for now.', -2, 17, 5),
    msg('conv-102', 'MEMBER', 'mem-102', 'Switched to EZ-bar today and forearm tightness is gone!', 0, 9, 18, false),
    msg('conv-102', 'MEMBER', 'mem-102', 'Can we also review my protein target for training vs rest days tomorrow?', 0, 9, 20, false),
  ];

  // Unread conversation with Ruth Alemayehu (1 unread member message).
  const ruthMessages: ChatMessage[] = [
    msg('conv-105', 'TRAINER', trainerId, 'Hi Ruth, checking in—try the 90/90 hip switches before walking intervals this week.', -3, 11, 0),
    msg('conv-105', 'MEMBER', 'mem-105', 'Thank you coach! I missed Monday due to travel but I am back at Kazanchis tomorrow morning.', 0, 7, 52, false),
  ];

  // Read conversation with Natnael Kebede.
  const natnaelMessages: ChatMessage[] = [
    msg('conv-106', 'MEMBER', 'mem-106', 'Hit 105kg for 5x5 on squat this morning with full depth.', -1, 8, 45),
    msg('conv-106', 'TRAINER', trainerId, 'Clean 5x5 work! Hold 105kg one more session to cement bar speed before 107.5kg.', -1, 9, 10),
  ];

  // Older thread with Hanna Girma.
  const hannaMessages: ChatMessage[] = [
    msg('conv-103', 'TRAINER', trainerId, 'Hi Hanna, checking in on your conditioning work—let me know when you are back in the gym.', -6, 15, 0),
  ];

  // Ended assignment read-only thread (FR-MSG-04).
  const endedMessages: ChatMessage[] = [
    msg('conv-109', 'MEMBER', 'mem-109', 'Thanks for the three-month coaching block, Yonas! Traveling for work next month.', -25, 13, 15),
    msg('conv-109', 'TRAINER', trainerId, 'You built a solid baseline, Abebe. Feel free to book a new coaching assignment anytime you are back.', -25, 14, 0),
  ];

  // Out-of-scope hidden messages.
  const hiddenMessages: ChatMessage[] = [
    msg('conv-901', 'MEMBER', 'mem-901', 'Private message to another trainer.', 0, 8, 0, false),
    msg('conv-902', 'MEMBER', 'mem-902', 'Private message from another gym.', 0, 8, 0, false),
  ];

  return {
    conversations,
    messages: [
      ...selamawitMessages,
      ...dawitMessages,
      ...ruthMessages,
      ...natnaelMessages,
      ...hannaMessages,
      ...endedMessages,
      ...hiddenMessages,
    ],
    seq: msgIdx,
  };
}

const GLOBAL_KEY = '__gym_portal_trainer_messages_store__';

type GlobalWithStore = typeof globalThis & {
  [GLOBAL_KEY]?: Map<string, MessagesStore>;
};

export function mockMessagesStore(
  trainerId: string,
  gymId = 'mock-gym-a',
  referenceDate: Date = new Date()
): MessagesStore {
  const g = globalThis as GlobalWithStore;
  if (!g[GLOBAL_KEY]) g[GLOBAL_KEY] = new Map();
  const key = `${trainerId}::${gymId}`;
  let store = g[GLOBAL_KEY].get(key);
  if (!store) {
    store = buildSeedStore(trainerId, gymId, referenceDate);
    g[GLOBAL_KEY].set(key, store);
  }
  return store;
}

export function resetMockMessagesStoreForTests(trainerId?: string, gymId?: string) {
  const g = globalThis as GlobalWithStore;
  if (!g[GLOBAL_KEY]) return;
  if (trainerId) {
    g[GLOBAL_KEY].delete(`${trainerId}::${gymId ?? 'mock-gym-a'}`);
  } else {
    g[GLOBAL_KEY].clear();
  }
}

export function buildConversationSummary(
  conv: StoredConversation,
  allMessages: ChatMessage[]
): ConversationSummary {
  const thread = allMessages
    .filter((m) => m.conversationId === conv.id)
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id));
  const latest = thread[thread.length - 1] ?? null;
  const unreadCount = thread.filter((m) => m.senderRole === 'MEMBER' && !m.readAt).length;

  return {
    id: conv.id,
    trainerId: conv.trainerId,
    gymId: conv.gymId,
    assignmentId: conv.assignmentId,
    assignmentStatus: conv.assignmentStatus,
    member: conv.member,
    lastMessagePreview: latest ? latest.body : null,
    lastMessageAt: latest ? latest.sentAt : null,
    lastMessageSenderRole: latest ? latest.senderRole : null,
    unreadCount,
  };
}
