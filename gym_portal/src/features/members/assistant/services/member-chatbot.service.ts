// Service layer for the Member Assistant RAG Chatbot (SRS FR-AI-12 & FR-AI-18).
// Isolated from UI so mock RAG answers can be swapped cleanly for backend Module 16 endpoints.
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { buildGroundedChatbotReply, resolveReplyLanguage } from '../lib/knowledge-retrieval';
import { MEMBER_ASSISTANT_SUGGESTED_QUESTIONS } from '../mocks/gym-knowledge-base.mock';
import type {
  AssistantChatMessage,
  AssistantLanguagePreference,
  ChatbotReplyResult,
  SuggestedQuestion,
} from '../types/member-assistant.types';
import {
  getMemberKnowledgeMetadata,
  MemberKnowledgeRetrievalError,
  searchMemberGymKnowledge,
} from './member-knowledge-retrieval.service';

export const ASSISTANT_PROMPT_LIMIT = 500;

export class MemberChatbotUnavailableError extends Error {
  constructor(message = 'Member Assistant is currently unavailable.') {
    super(message);
    this.name = 'MemberChatbotUnavailableError';
  }
}

export async function getMemberChatbotBootstrap(context: {
  gymId: string;
  gymName: string;
  memberName: string;
}): Promise<{
  suggestedQuestions: SuggestedQuestion[];
  initialMessages: AssistantChatMessage[];
  knowledgeDocCount: number;
  knowledgeLastIndexedAt: string;
}> {
  if (!isMockDataEnabled()) {
    throw new MemberChatbotUnavailableError(
      'Member AI Assistant requires backend AI integration (FR-AI-12) or mock demo mode.'
    );
  }

  const meta = await getMemberKnowledgeMetadata({
    gymId: context.gymId,
    gymName: context.gymName,
  });

  const initialMessages: AssistantChatMessage[] = [];

  return {
    suggestedQuestions: MEMBER_ASSISTANT_SUGGESTED_QUESTIONS,
    initialMessages,
    knowledgeDocCount: meta.docCount,
    knowledgeLastIndexedAt: meta.lastIndexedAt,
  };
}

export async function sendMemberAssistantQuestion(options: {
  memberId: string;
  gymId: string;
  gymName: string;
  question: string;
  languagePreference?: AssistantLanguagePreference;
  simulateUnavailable?: boolean;
}): Promise<ChatbotReplyResult> {
  if (!options.memberId || !options.gymId) {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Member gym session is required before asking the assistant.',
    };
  }

  const trimmed = options.question.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Enter a question about your gym before sending.',
    };
  }

  if (trimmed.length > ASSISTANT_PROMPT_LIMIT) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: `Please keep your question within ${ASSISTANT_PROMPT_LIMIT} characters.`,
    };
  }

  const language = resolveReplyLanguage(trimmed, options.languagePreference ?? 'AUTO');

  if (options.simulateUnavailable || !isMockDataEnabled()) {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message:
        language === 'AM'
          ? 'የAI አገልግሎት ለጊዜው አይገኝም። መደበኛ የጂም አገልግሎቶች እና የእቅድ ገጾች በተለመደው ሁኔታ ይሰራሉ።'
          : 'AI Assistant is temporarily unavailable. Normal gym portal features continue to work normally.',
    };
  }

  try {
    const sources = await searchMemberGymKnowledge({
      gymId: options.gymId,
      gymName: options.gymName,
      query: trimmed,
      language,
      maxResults: 2,
    });

    const formatted = buildGroundedChatbotReply({
      gymName: options.gymName,
      language,
      sources,
    });

    const now = Date.now();
    const memberMessage: AssistantChatMessage = {
      id: `member-q-${now}`,
      senderRole: 'MEMBER',
      body: trimmed,
      language,
      createdAt: new Date(now).toISOString(),
      isAiGenerated: false,
      status: 'SENT',
    };

    const assistantMessage: AssistantChatMessage = {
      id: `assistant-a-${now + 1}`,
      senderRole: 'ASSISTANT',
      body: formatted.body,
      language,
      createdAt: new Date(now + 100).toISOString(),
      isAiGenerated: true,
      status: 'SENT',
      groundStatus: formatted.groundStatus,
      sources: sources.length > 0 ? sources : undefined,
    };

    return {
      ok: true,
      memberMessage,
      assistantMessage,
    };
  } catch (error) {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message:
        error instanceof MemberKnowledgeRetrievalError
          ? error.message
          : 'Unable to reach gym knowledge sources right now.',
    };
  }
}
