export { ManagerAssistantContent, ManagerAssistantSkeleton } from './components/manager-assistant';
export {
  ManagerAssistantUnavailableError,
  getManagerAssistantData,
} from './services/manager-assistant.service';
export {
  SUGGESTED_ASSISTANT_QUESTIONS,
  answerAssistantQuestion,
  buildAnalysisSummary,
  buildSimulationScenario,
  deriveBusinessInsights,
} from './lib/assistant-engine';
export type {
  AssistantChatMessage,
  AssistantFocusArea,
  AssistantInsightPriority,
  AssistantSimulationKind,
  BusinessInsight,
  ManagerAssistantData,
  SimulationMetricRow,
  SimulationScenario,
} from './types/manager-assistant.types';
