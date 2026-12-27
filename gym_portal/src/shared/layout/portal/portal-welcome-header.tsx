function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function firstNameOf(fullName: string, fallback: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return fallback;
  return trimmed.split(/\s+/)[0];
}

/**
 * Compact personalized greeting header shared across portal dashboards.
 */
export function PortalWelcomeHeader({
  fullName,
  referenceDateIso,
  subtitle = "Here's your overview for today.",
  fallbackName = 'there',
}: {
  fullName: string;
  referenceDateIso: string;
  subtitle?: string;
  fallbackName?: string;
}) {
  const greeting = greetingForHour(new Date(referenceDateIso).getHours());
  const firstName = firstNameOf(fullName, fallbackName);

  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold tracking-tight text-white drop-shadow-sm">
        {greeting}, {firstName}
      </h2>
      <p className="mt-1 text-sm text-white/80">{subtitle}</p>
    </div>
  );
}
