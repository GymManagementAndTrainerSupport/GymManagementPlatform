import { PortalWelcomeHeader } from '@/shared/layout/portal/portal-welcome-header';
import type { TrainerProfileSummary } from '../types/trainer-dashboard.types';

export function WelcomeHeader({
  trainer,
  referenceDateIso,
}: {
  trainer: TrainerProfileSummary;
  referenceDateIso: string;
}) {
  return (
    <PortalWelcomeHeader
      fullName={trainer.fullName}
      referenceDateIso={referenceDateIso}
      subtitle="Here's your overview for today."
      fallbackName="Trainer"
    />
  );
}
