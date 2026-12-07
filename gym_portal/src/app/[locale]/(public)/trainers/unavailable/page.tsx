import { notFound } from 'next/navigation';

// Target of the proxy for trainer profiles that are not public. Static, so the response is a real
// 404 (trainers/not-found.tsx), not a streamed page. The slug "unavailable" is reserved.
export default function UnavailableTrainerProfile() {
  notFound();
}
