import type { TrainerProfileSummary } from '../types/trainer-dashboard.types';

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function firstNameOf(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Trainer';
  return trimmed.split(/\s+/)[0];
}

export function WelcomeHeader({
  trainer,
  referenceDateIso,
}: {
  trainer: TrainerProfileSummary;
  referenceDateIso: string;
}) {
  const greeting = greetingForHour(new Date(referenceDateIso).getHours());
  const firstName = firstNameOf(trainer.fullName);

  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold tracking-tight text-white drop-shadow-sm">
        {greeting}, {firstName}
      </h2>
      <p className="mt-1 text-sm text-white/80">Here&apos;s your overview for today.</p>
    </div>
  );
}
