/**
 * Formats an exercise rest duration in seconds for display ("90 s", "2 min", "—").
 */
export function formatRestDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} min`;
  return `${seconds} s`;
}
