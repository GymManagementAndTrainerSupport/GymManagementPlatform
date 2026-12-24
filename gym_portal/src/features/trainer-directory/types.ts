// Contract for the public trainer directory (SRS FR-DIR-08, FR-TRN-13, FR-TRN-14).
// The backend does not expose these endpoints yet: these types are the shape the page expects
// from `GET /public/trainers/filters` and `GET /public/trainers` (see api/trainer-directory-api.ts).
// Only published profiles of trainers at active gyms, and only their public profile fields:
// never contact details, assigned members, client notes, schedules or other private data.

export type Option = { id: string; name: string };

/** Filter values the visitor can choose from, supplied by the backend. */
export type TrainerFilterOptions = {
  specialties: Option[];
  cities: Option[];
  /** Active gyms that have at least one published trainer. */
  gyms: Option[];
};

/** Everything that defines one search. Kept in the URL so it can be shared. */
export type TrainerQuery = {
  q: string;
  specialty: string | null;
  city: string | null;
  gym: string | null;
  page: number;
};

/** One gym the trainer works at, with the branches there (a trainer may work at several gyms). */
export type TrainerAffiliation = {
  gym: { id: string; slug: string; name: string };
  branches: { id: string; name: string; city: string; area: string | null }[];
};

/** A published public trainer profile (FR-TRN-13). Missing fields are null or empty, never invented. */
export type PublicTrainer = {
  id: string;
  /** Used in the public profile URL (/trainers/{slug}). */
  slug: string;
  name: string;
  photo: { url: string; alt: string } | null;
  bio: string | null;
  specialties: string[];
  certifications: string[];
  yearsOfExperience: number | null;
  languages: string[];
  /** Active gyms only; the gym matching the current filter (if any) comes first. */
  affiliations: TrainerAffiliation[];
};

export type TrainerPage = { items: PublicTrainer[]; total: number; page: number; pageSize: number };

export type TrainerResultsState = { status: 'ready'; data: TrainerPage } | { status: 'error' };
