import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  mockGetGymSite,
  resetMockGymSiteOverridesForTest,
} from '@/features/gym-site/api/mock/mock-gym-sites';
import {
  areWebsiteConfigsEqual,
  buildSiteFromWebsiteConfig,
  evaluateBrandingContrast,
  hasWebsiteValidationErrors,
  isValidHexColor,
  moveArrayItem,
  normalizeHexInput,
  validateWebsiteConfig,
} from '../lib/manager-website-rules';
import { resetMockManagerWebsiteForTest } from '../mocks/manager-website.mock';
import {
  ManagerWebsiteUnavailableError,
  createWebsitePreviewDraft,
  getAuthorizedPreviewDraft,
  getManagerWebsiteData,
  saveManagerWebsite,
} from '../services/manager-website.service';

const REF_DATE = new Date('2026-12-30T12:00:00Z');

describe('manager website rules', () => {
  it('validates and normalizes HEX color values', () => {
    expect(isValidHexColor('#f97316')).toBe(true);
    expect(isValidHexColor('#1D4ED8')).toBe(true);
    expect(isValidHexColor('#fff')).toBe(false);
    expect(isValidHexColor('orange')).toBe(false);
    expect(normalizeHexInput('F97316')).toBe('#f97316');
    expect(normalizeHexInput(' #0F172A ')).toBe('#0f172a');
  });

  it('flags low-contrast brand color combinations with warnings', () => {
    const poor = evaluateBrandingContrast('#777777', '#888888');
    expect(poor.hasWarning).toBe(true);
    expect(poor.primaryOnLight.passesAA).toBe(false);

    const lightYellow = evaluateBrandingContrast('#ffff00', '#111827');
    expect(lightYellow.hasWarning).toBe(true);
    expect(lightYellow.primaryOnLight.passesAA).toBe(false);

    const strong = evaluateBrandingContrast('#1d4ed8', '#f59e0b');
    expect(strong.primaryOnLight.passesAA).toBe(true);
  });

  it('reorders items safely without mutating the source array', () => {
    const original = ['a', 'b', 'c'];
    expect(moveArrayItem(original, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveArrayItem(original, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveArrayItem(original, 0, -1)).toBe(original);
    expect(original).toEqual(['a', 'b', 'c']);
  });

  it('validates required gym website fields cleanly', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    const data = await getManagerWebsiteData({
      gymId: 'mock-gym-a',
      subdomain: 'sample-gym-a',
      referenceDate: REF_DATE,
    });

    expect(hasWebsiteValidationErrors(validateWebsiteConfig(data.config))).toBe(false);

    const invalid = {
      ...data.config,
      name: '   ',
      description: '',
      contactEmail: 'not-an-email',
      primaryColor: '#xyz',
      services: [{ id: 's1', name: '', description: '' }],
      policies: [{ id: 'p1', title: 'Hours', body: '' }],
      faqs: [{ id: 'f1', question: '', answer: 'Yes' }],
    };
    const errors = validateWebsiteConfig(invalid);
    expect(errors.name).toBeTruthy();
    expect(errors.description).toBeTruthy();
    expect(errors.contactEmail).toBeTruthy();
    expect(errors.primaryColor).toBeTruthy();
    expect(errors.services).toBeTruthy();
    expect(errors.policies).toBeTruthy();
    expect(errors.faqs).toBeTruthy();
    expect(areWebsiteConfigsEqual(data.config, invalid)).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe('manager website service & preview drafts', () => {
  beforeEach(() => {
    resetMockGymSiteOverridesForTest();
    resetMockManagerWebsiteForTest();
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockGymSiteOverridesForTest();
    resetMockManagerWebsiteForTest();
  });

  it('throws ManagerWebsiteUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(
      getManagerWebsiteData({ gymId: 'mock-gym-a', subdomain: 'sample-gym-a' })
    ).rejects.toBeInstanceOf(ManagerWebsiteUnavailableError);
  });

  it('switches template and saves public info without overwriting preserved fields', async () => {
    const initial = await getManagerWebsiteData({
      gymId: 'mock-gym-a',
      subdomain: 'sample-gym-a',
      referenceDate: REF_DATE,
    });

    const updatedConfig = {
      ...initial.config,
      template: 'boutique' as const,
      name: 'Sample Gym A Updated',
      primaryColor: '#1d4ed8',
      secondaryColor: '#f59e0b',
      policies: [
        {
          id: 'pol-1',
          title: 'Membership freeze policy',
          body: 'Active members may freeze up to 30 days per year.',
        },
      ],
      faqs: [
        {
          id: 'faq-1',
          question: 'Do you offer parking?',
          answer: 'Yes, basement parking is available at Bole Main Branch.',
        },
      ],
    };

    const saved = await saveManagerWebsite(
      { gymId: 'mock-gym-a', subdomain: 'sample-gym-a', referenceDate: REF_DATE },
      updatedConfig
    );
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;

    const liveSite = await mockGetGymSite('sample-gym-a');
    expect(liveSite?.website.template).toBe('boutique');
    expect(liveSite?.gym.name).toBe('Sample Gym A Updated');
    expect(liveSite?.website.primaryColor).toBe('#1d4ed8');
    expect(liveSite?.policies).toHaveLength(1);
    expect(liveSite?.faqs).toHaveLength(1);
    // Existing gallery photos are preserved
    expect(liveSite?.gallery.length).toBe(initial.config.photos.length);
  });

  it('builds a live unsaved preview draft scoped strictly to the authorized gym', async () => {
    const initial = await getManagerWebsiteData({
      gymId: 'mock-gym-a',
      subdomain: 'sample-gym-a',
      referenceDate: REF_DATE,
    });

    const previewConfig = {
      ...initial.config,
      template: 'classic' as const,
      tagline: 'Unsaved Preview Tagline',
    };

    const draft = await createWebsitePreviewDraft(
      { locale: 'en', gymId: 'mock-gym-a', subdomain: 'sample-gym-a', referenceDate: REF_DATE },
      previewConfig
    );
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;

    const authorizedSite = getAuthorizedPreviewDraft(draft.draftId, 'mock-gym-a');
    expect(authorizedSite?.website.template).toBe('classic');
    expect(authorizedSite?.gym.tagline).toBe('Unsaved Preview Tagline');

    // Cross-gym access denied
    expect(getAuthorizedPreviewDraft(draft.draftId, 'mock-gym-b')).toBeNull();

    // Ensure saved public site was NOT modified by preview
    const liveSite = await mockGetGymSite('sample-gym-a');
    expect(liveSite?.gym.tagline).not.toBe('Unsaved Preview Tagline');

    // Pure mapping keeps active branch info synchronized
    const mapped = buildSiteFromWebsiteConfig(
      initial.baseSite,
      previewConfig,
      initial.activeBranches
    );
    expect(mapped.branches.length).toBe(initial.activeBranches.length);
    expect(mapped.branches[0]?.name).toBe(initial.activeBranches[0]?.name);
  });
});
