import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { MemberChatbotUnavailableError } from '../services/member-chatbot.service';
import {
  getMemberAssistantPageData,
  MemberRecommendationsUnavailableError,
} from '../services/workout-recommendations.service';
import { MemberAdaptiveTrainingWorkspace } from './member-adaptive-training-workspace';
import { MemberAssistantSkeleton } from './member-assistant-chat-panel';
import { MemberAssistantWorkspace } from './member-assistant-workspace';

export { MemberAssistantSkeleton };

export function MemberAdaptiveTrainingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Workout Advice" className="space-y-4">
      <div className="h-5 w-44 animate-pulse rounded bg-white/10" />
      <div className="h-80 animate-pulse rounded-lg border border-white/15 bg-white/10 backdrop-blur-md" />
    </div>
  );
}

/**
 * Primary Member AI Assistant page featuring the gym-grounded RAG chatbot (FR-AI-12).
 */
export async function MemberAssistantContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data;
  try {
    data = await getMemberAssistantPageData({
      memberId: session.user.id,
      memberName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof MemberChatbotUnavailableError ||
      error instanceof MemberRecommendationsUnavailableError
        ? error.message
        : 'Something went wrong while loading the AI Assistant. Please try again.';
    return <PortalErrorState title="Unable to load AI Assistant" message={message} />;
  }

  return <MemberAssistantWorkspace locale={locale} initialData={data} />;
}

/**
 * Separate Adaptive Training page presenting workout recommendations and trainer plan-change
 * draft proposals (FR-AI-15 / FR-AI-16).
 */
export async function MemberAdaptiveTrainingContent({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let data;
  try {
    data = await getMemberAssistantPageData({
      memberId: session.user.id,
      memberName: session.user.fullName,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
    });
  } catch (error) {
    const message =
      error instanceof MemberRecommendationsUnavailableError ||
      error instanceof MemberChatbotUnavailableError
        ? error.message
        : 'Something went wrong while loading Workout Advice. Please try again.';
    return <PortalErrorState title="Unable to load Workout Advice" message={message} />;
  }

  return (
    <MemberAdaptiveTrainingWorkspace
      locale={locale}
      defaultScenarioKey={data.defaultScenarioKey}
      scenarios={data.scenarios}
      initialRecommendation={data.initialRecommendation}
    />
  );
}
