'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import type { Locale } from '@/shared/i18n/config';
import { chooseRelationship } from '../actions';
import type { Relationship } from '../types';
import type { AuthDictionary } from './types';

type Group = { key: string; name: string; fromHint: boolean; relationships: Relationship[] };

/** Relationships by gym, the gym whose website the person came from first. */
export function groupRelationships(
  relationships: Relationship[],
  t: AuthDictionary,
  hint: string | null
): Group[] {
  const groups = new Map<string, Group>();
  for (const relationship of relationships) {
    const key = relationship.gym?.id ?? 'platform';
    const group = groups.get(key) ?? {
      key,
      name: relationship.gym?.name ?? t.continue.platform,
      fromHint: !!hint && relationship.gym?.subdomain === hint,
      relationships: [],
    };
    group.relationships.push(relationship);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => Number(b.fromHint) - Number(a.fromHint));
}

/**
 * "Continue as": one button per gym and role the backend lists (FR-ACC-13/14). Choosing sends
 * the relationship to the backend, which checks it and scopes the session to it.
 */
export function RelationshipSelector({
  t,
  locale,
  relationships,
  next,
  gym,
}: {
  t: AuthDictionary;
  locale: Locale;
  relationships: Relationship[];
  next: string | null;
  gym: string | null;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <form action={chooseRelationship} className="grid gap-6">
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}
      {gym && <input type="hidden" name="gym" value={gym} />}
      {groupRelationships(relationships, t, gym).map((group) => (
        <section key={group.key} aria-labelledby={`gym-${group.key}`}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
            <h2
              id={`gym-${group.key}`}
              className="font-heading text-xl font-semibold tracking-[0.02em] uppercase"
            >
              {group.name}
            </h2>
            {group.fromHint && (
              <p className="text-brand-400 text-xs font-bold">{t.continue.fromGym}</p>
            )}
          </div>
          <ul className="grid gap-2">
            {group.relationships.map((relationship) => (
              <li key={relationship.id}>
                <Choice
                  relationship={relationship}
                  gymName={group.name}
                  t={t}
                  active={chosen === relationship.id}
                  onChoose={() => setChosen(relationship.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </form>
  );
}

function Choice({
  relationship,
  gymName,
  t,
  active,
  onChoose,
}: {
  relationship: Relationship;
  gymName: string;
  t: AuthDictionary;
  active: boolean;
  onChoose: () => void;
}) {
  const { pending } = useFormStatus();
  const role = t.continue.roles[relationship.role];
  return (
    <button
      type="submit"
      name="relationshipId"
      value={relationship.id}
      onClick={onChoose}
      disabled={pending}
      aria-label={`${gymName} — ${role}`}
      aria-busy={(pending && active) || undefined}
      className="group hover:border-brand-400 focus-visible:outline-brand-400 flex min-h-14 w-full items-center justify-between gap-4 border border-white/15 bg-white/[0.03] px-4 text-left focus-visible:outline-2 disabled:opacity-60 motion-safe:transition-colors"
    >
      <span className="font-semibold">{role}</span>
      <span className="text-brand-400 text-xs font-bold tracking-[0.1em] uppercase">
        {pending && active ? t.continue.submitting : `${t.continue.submit} →`}
      </span>
    </button>
  );
}
