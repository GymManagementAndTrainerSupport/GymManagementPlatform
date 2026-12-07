import { TrainerProfileNotFound } from '@/features/trainer-directory';

// Unknown, hidden, or inactive-gym trainer profile (also the proxy target trainers/unavailable).
export default function NotFound() {
  return <TrainerProfileNotFound />;
}
