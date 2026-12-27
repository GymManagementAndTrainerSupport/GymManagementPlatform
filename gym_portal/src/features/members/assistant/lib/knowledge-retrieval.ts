// Pure knowledge retrieval & grounded answer formatting for the Member Assistant demo (FR-AI-12).
// Replaces keyword/topic scoring with vector RAG retrieval once the backend AI module connects.
import type {
  AssistantLanguage,
  AssistantLanguagePreference,
  GymKnowledgeDocument,
  RetrievedKnowledgeSource,
} from '../types/member-assistant.types';

const ETHIOPIC_PATTERN = /[\u1200-\u137F]/;

/** Normalize free text into searchable lowercase tokens while preserving Ethiopic words. */
export function tokenizeQuery(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
}

/** Detect whether the member typed Amharic script or explicitly chose Amharic output. */
export function resolveReplyLanguage(
  query: string,
  preference: AssistantLanguagePreference
): AssistantLanguage {
  if (preference === 'EN' || preference === 'AM') return preference;
  return ETHIOPIC_PATTERN.test(query) ? 'AM' : 'EN';
}

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'with',
  'you',
  'your',
  'what',
  'when',
  'where',
  'which',
  'who',
  'why',
  'how',
  'can',
  'could',
  'would',
  'does',
  'have',
  'has',
  'had',
  'about',
  'this',
  'that',
  'these',
  'those',
  'there',
  'their',
  'gym',
  'sample',
  'do',
  'did',
  'is',
  'am',
  'an',
  'as',
  'at',
  'be',
  'by',
  'if',
  'in',
  'into',
  'it',
  'its',
  'me',
  'my',
  'no',
  'of',
  'on',
  'or',
  'so',
  'to',
  'up',
  'we',
  'እና',
  'ስንት',
  'ነው',
  'ናቸው',
  'ምን',
  'አለ',
  'አላችሁ',
  'እንዴት',
  'መቼ',
]);

/** Common Amharic/English intent aliases so cross-language queries match reliably. */
const TOPIC_ALIASES: Record<string, string[]> = {
  hours: [
    'hours',
    'hour',
    'open',
    'opening',
    'close',
    'closing',
    'schedule',
    'time',
    'sunday',
    'ሰዓት',
    'መክፈቻ',
    'መዝጊያ',
  ],
  membership: [
    'membership',
    'plan',
    'plans',
    'price',
    'prices',
    'pricing',
    'cost',
    'fee',
    'monthly',
    'yearly',
    'etb',
    'አባልነት',
    'ዋጋ',
    'ክፍያ',
    'ወርሃዊ',
    'አመታዊ',
  ],
  facilities: [
    'facility',
    'facilities',
    'equipment',
    'weights',
    'dumbbell',
    'barbell',
    'cardio',
    'locker',
    'lockers',
    'shower',
    'showers',
    'class',
    'classes',
    'መሳሪያ',
    'ፋሲሊቲ',
    'ሻወር',
    'ሎከር',
  ],
  policies: [
    'rule',
    'rules',
    'policy',
    'policies',
    'etiquette',
    'qr',
    'towel',
    'shoes',
    'check-in',
    'checkin',
    'ደንብ',
    'ህግ',
    'ፖሊሲ',
    'ፎጣ',
    'መግቢያ',
  ],
  branches: [
    'branch',
    'branches',
    'bole',
    'kazanchis',
    'freeze',
    'pause',
    'transfer',
    'guest',
    'ቅርንጫፍ',
    'ቦሌ',
    'ካዛንቺስ',
    'ማቆም',
  ],
};

function expandTokenVariants(token: string): string[] {
  const variants = [token];
  // Strip common Amharic prepositional prefix "የ" (e.g. የወርሃዊ -> ወርሃዊ) cleanly.
  if (ETHIOPIC_PATTERN.test(token) && token.startsWith('የ') && token.length > 3) {
    variants.push(token.slice(1));
  }
  return variants;
}

function expandQueryTokens(tokens: string[]): string[] {
  const expanded = new Set<string>();
  for (const raw of tokens) {
    if (STOPWORDS.has(raw)) continue;
    for (const token of expandTokenVariants(raw)) {
      expanded.add(token);
      for (const group of Object.values(TOPIC_ALIASES)) {
        if (group.some((alias) => token === alias)) {
          for (const alias of group) expanded.add(alias);
        }
      }
    }
  }
  return Array.from(expanded);
}

/**
 * Retrieves top-matching approved documents strictly scoped to `gymId`.
 * Returns `[]` when no document reaches the relevance threshold so answers never fabricate facts.
 */
export function retrieveGymKnowledge(options: {
  query: string;
  gymId: string;
  documents: GymKnowledgeDocument[];
  language: AssistantLanguage;
  maxResults?: number;
}): RetrievedKnowledgeSource[] {
  const { query, gymId, documents, language, maxResults = 2 } = options;
  const rawTokens = tokenizeQuery(query)
    .filter((t) => !STOPWORDS.has(t))
    .flatMap(expandTokenVariants);
  if (rawTokens.length === 0) return [];

  const searchTokens = expandQueryTokens(rawTokens);
  const gymDocs = documents.filter((doc) => doc.gymId === gymId);

  const scored: RetrievedKnowledgeSource[] = [];

  for (const doc of gymDocs) {
    const title = language === 'AM' ? doc.titleAm : doc.titleEn;
    const content = language === 'AM' ? doc.contentAm : doc.contentEn;
    const titleTokens = new Set(tokenizeQuery(`${doc.titleEn} ${doc.titleAm}`));
    const contentTokens = new Set(tokenizeQuery(`${doc.contentEn} ${doc.contentAm}`));
    const keywordSet = new Set(doc.keywords.map((k) => k.toLowerCase()));

    let directKeywordOrTitleHits = 0;
    let score = 0;

    for (const token of rawTokens) {
      if (keywordSet.has(token) || titleTokens.has(token)) {
        directKeywordOrTitleHits += 1;
        score += 4;
      } else if (contentTokens.has(token)) {
        score += 1;
      }
    }

    for (const token of searchTokens) {
      if (keywordSet.has(token)) {
        score += 2;
      } else if (titleTokens.has(token)) {
        score += 1;
      }
    }

    // Require at least one direct domain keyword/title match so generic adjectives never trigger false grounding.
    if (directKeywordOrTitleHits === 0 || score < 6) continue;

    scored.push({
      documentId: doc.id,
      title,
      category: doc.category,
      snippet: content,
      updatedAt: doc.updatedAt,
      score,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults);
}

/**
 * Formats a strictly grounded response from retrieved gym sources, or returns an honest
 * unsupported-question fallback instructing the member to check with gym staff.
 */
export function buildGroundedChatbotReply(options: {
  gymName: string;
  language: AssistantLanguage;
  sources: RetrievedKnowledgeSource[];
}): { body: string; groundStatus: 'GROUNDED' | 'UNSUPPORTED' } {
  const { gymName, language, sources } = options;

  if (sources.length === 0) {
    if (language === 'AM') {
      return {
        groundStatus: 'UNSUPPORTED',
        body: `ይህን ጥያቄ የሚመልስ የጸደቀ መረጃ በ${gymName} የእውቀት ቋት ውስጥ አልተገኘም። ያልተረጋገጠ መረጃ አላቀርብም — እባክዎ ትክክለኛውን መረጃ ከጂም ሪሴፕሽን ወይም ሰራተኞች ይጠይቁ።`,
      };
    }
    return {
      groundStatus: 'UNSUPPORTED',
      body: `I couldn't find confirmed information for that question in ${gymName}'s approved knowledge base. I won't guess policies, facilities, or pricing — please check directly with ${gymName} front-desk staff.`,
    };
  }

  const lines = sources.map((source) => source.snippet);
  return {
    groundStatus: 'GROUNDED',
    body: `${lines.join('\n\n')}`,
  };
}
