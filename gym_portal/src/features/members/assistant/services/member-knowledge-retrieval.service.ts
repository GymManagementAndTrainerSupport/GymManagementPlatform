// Data-access & retrieval abstraction for gym-approved knowledge documents (FR-AI-12 / FR-AI-13).
// Swap this module to call backend RAG / vector retrieval endpoints once Module 16 is ready.
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { retrieveGymKnowledge } from '../lib/knowledge-retrieval';
import { getMockGymKnowledgeDocuments } from '../mocks/gym-knowledge-base.mock';
import type {
  AssistantLanguage,
  RetrievedKnowledgeSource,
} from '../types/member-assistant.types';

export class MemberKnowledgeRetrievalError extends Error {
  constructor(message = 'Knowledge retrieval service is temporarily unavailable.') {
    super(message);
    this.name = 'MemberKnowledgeRetrievalError';
  }
}

export async function getMemberKnowledgeMetadata(context: {
  gymId: string;
  gymName: string;
}): Promise<{ docCount: number; lastIndexedAt: string }> {
  if (!isMockDataEnabled()) {
    return { docCount: 0, lastIndexedAt: new Date(0).toISOString() };
  }

  const docs = getMockGymKnowledgeDocuments({
    gymId: context.gymId,
    gymName: context.gymName,
  });

  const latest = docs.reduce(
    (max, doc) => (doc.updatedAt > max ? doc.updatedAt : max),
    '2026-12-01T00:00:00.000Z'
  );

  return {
    docCount: docs.length,
    lastIndexedAt: latest,
  };
}

export async function searchMemberGymKnowledge(options: {
  gymId: string;
  gymName: string;
  query: string;
  language: AssistantLanguage;
  maxResults?: number;
}): Promise<RetrievedKnowledgeSource[]> {
  if (!isMockDataEnabled()) {
    throw new MemberKnowledgeRetrievalError(
      'Backend RAG knowledge service is not connected yet.'
    );
  }

  const docs = getMockGymKnowledgeDocuments({
    gymId: options.gymId,
    gymName: options.gymName,
  });

  return retrieveGymKnowledge({
    query: options.query,
    gymId: options.gymId,
    documents: docs,
    language: options.language,
    maxResults: options.maxResults ?? 2,
  });
}
