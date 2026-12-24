import { notFound } from 'next/navigation';

// Target of the proxy for hosts that match no public gym website. Static, so the response is a
// real 404 (the not-found page of /sites), not a streamed page.
export default function UnavailableGymSite() {
  notFound();
}
