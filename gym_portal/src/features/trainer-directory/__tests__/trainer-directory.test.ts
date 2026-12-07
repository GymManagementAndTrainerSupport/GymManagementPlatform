import { describe, expect, it } from 'vitest';
import {
  mockFetchTrainerFilters,
  mockGetTrainer,
  mockSearchTrainers,
} from '../api/mock/mock-trainers';
import {
  clearFilters,
  countActiveFilters,
  parseQuery,
  serializeQuery,
  toRequestParams,
} from '../lib/query';

const params = (search: string) => new URLSearchParams(search);
const search = (query: string) => mockSearchTrainers(params(`pageSize=48&${query}`));
const names = async (query: string) => (await search(query)).items.map((t) => t.name);

describe('trainer query', () => {
  it('round-trips through the URL and drops defaults', () => {
    const query = parseQuery(
      params('q=ann&specialty=strength&city=addis-ababa&gym=sample-gym-a&page=3')
    );
    expect(query).toEqual({
      q: 'ann',
      specialty: 'strength',
      city: 'addis-ababa',
      gym: 'sample-gym-a',
      page: 3,
    });
    expect(parseQuery(serializeQuery(query))).toEqual(query);
    expect(serializeQuery(parseQuery(params('page=1&q='))).toString()).toBe('');
  });

  it('ignores invalid pages and caps the request page size', () => {
    expect(parseQuery(params('page=-4')).page).toBe(1);
    expect(Number(toRequestParams(parseQuery(params(''))).get('pageSize'))).toBeLessThanOrEqual(48);
  });

  it('clears filters, keeping the name search only when asked', () => {
    const query = parseQuery(params('q=ann&specialty=strength&gym=x'));
    expect(countActiveFilters(query)).toBe(2);
    expect(clearFilters(query, true)).toMatchObject({ q: 'ann', specialty: null, gym: null });
    expect(clearFilters(query, false).q).toBe('');
  });
});

describe('mock trainer directory (backend contract)', () => {
  it('shows only published profiles of active gyms', async () => {
    const all = await names('');
    expect(all).not.toContain('Sample Trainer 17'); // unpublished
    expect(all).not.toContain('Sample Trainer 18'); // inactive gym
    expect(all).toHaveLength(16);
  });

  it('searches by partial name, case-insensitively', async () => {
    expect(await names('q=TRAINER 1')).toEqual([
      'Sample Trainer 1',
      'Sample Trainer 10',
      'Sample Trainer 11',
      'Sample Trainer 12',
      'Sample Trainer 13',
      'Sample Trainer 14',
      'Sample Trainer 15',
      'Sample Trainer 16',
    ]);
  });

  it('filters by specialty, gym and city, and combines them', async () => {
    expect(await names('specialty=powerlifting')).toEqual([
      'Sample Trainer 1',
      'Sample Trainer 12',
    ]);
    expect(await names('gym=sample-gym-k')).toEqual(['Sample Trainer 10', 'Sample Trainer 11']);
    expect((await names('city=addis-ababa')).length).toBe(16);
    expect(await names('city=elsewhere')).toEqual([]);
    expect(await names('gym=sample-gym-a&specialty=mobility')).toEqual(['Sample Trainer 3']);
    expect(await names('gym=sample-gym-a&specialty=mobility&q=2')).toEqual([]);
  });

  it('keeps every gym of a trainer, with the filtered gym first', async () => {
    const [trainer] = (await search('gym=sample-gym-k&q=Trainer 10')).items;
    expect(trainer.affiliations.map((a) => a.gym.slug)).toEqual(['sample-gym-k', 'sample-gym-i']);
    expect(trainer.affiliations[0].branches[0]).toMatchObject({
      name: 'Only branch',
      city: 'Addis Ababa',
    });
  });

  it('paginates', async () => {
    const page = await mockSearchTrainers(params('pageSize=5&page=4'));
    expect(page).toMatchObject({ total: 16, page: 4, pageSize: 5 });
    expect(page.items).toHaveLength(1);
  });

  it('offers only filter values that lead to visible trainers', async () => {
    const options = await mockFetchTrainerFilters();
    expect(options.cities).toEqual([{ id: 'addis-ababa', name: 'Addis Ababa' }]);
    expect(options.gyms.map((g) => g.id)).not.toContain('sample-gym-z');
    expect(options.gyms.map((g) => g.id)).not.toContain('sample-gym-h'); // no trainers
  });

  it('exposes public profile fields only', async () => {
    const [trainer] = (await search('')).items;
    expect(Object.keys(trainer).sort()).toEqual(
      [
        'affiliations',
        'bio',
        'certifications',
        'id',
        'languages',
        'name',
        'photo',
        'slug',
        'specialties',
        'yearsOfExperience',
      ].sort()
    );
  });

  it('serves a profile only when it is public', async () => {
    expect((await mockGetTrainer('sample-trainer-1'))?.name).toBe('Sample Trainer 1');
    expect(await mockGetTrainer('sample-trainer-17')).toBeNull(); // hidden
    expect(await mockGetTrainer('sample-trainer-18')).toBeNull(); // inactive gym
    expect(await mockGetTrainer('nobody')).toBeNull();
  });
});
