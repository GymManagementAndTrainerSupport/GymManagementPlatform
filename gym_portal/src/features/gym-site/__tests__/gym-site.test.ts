import { describe, expect, it } from 'vitest';
import { mockGetGymSite } from '../api/mock/mock-gym-sites';
import {
  buildGymSiteHref,
  siteBasePath,
  siteOrigin,
  subdomainFromHost,
  usesPathFallback,
} from '../lib/host';
import { adjustForContrast, brandVariables, contrastRatio } from '../lib/theme';

describe('subdomain resolution', () => {
  it('maps a gym subdomain of the root domain to the gym, ignoring the port', () => {
    expect(subdomainFromHost('alpha.localhost:3000')).toBe('alpha');
    expect(subdomainFromHost('ALPHA.localhost:4000')).toBe('alpha');
    expect(subdomainFromHost('sample-gym-a.localhost')).toBe('sample-gym-a');
  });

  it('treats the platform, reserved names and foreign hosts as "no gym"', () => {
    for (const host of [
      'localhost:3000',
      'www.localhost:3000',
      'api.localhost',
      'a.b.localhost',
      'evil.com',
      'alpha.localhost.evil.com',
      'alphalocalhost',
      '-bad.localhost',
      '127.0.0.1:3000',
      null,
    ]) {
      expect(subdomainFromHost(host)).toBeNull();
    }
  });

  it('builds the canonical origin from the subdomain', () => {
    expect(siteOrigin('alpha')).toBe('http://alpha.localhost:3000');
  });

  it('uses path-based fallback automatically on *.vercel.app hosts and builds prefixed links', () => {
    expect(usesPathFallback('gym-portal-demo.vercel.app')).toBe(true);
    expect(usesPathFallback('localhost:3000')).toBe(false);
    expect(subdomainFromHost('sample-gym-a.gym-portal-demo.vercel.app')).toBeNull();
    expect(siteBasePath('sample-gym-a')).toBe('/sites/sample-gym-a/live');
    expect(buildGymSiteHref({ path: '/', basePath: '/sites/sample-gym-a/live' })).toBe(
      '/sites/sample-gym-a/live'
    );
    expect(buildGymSiteHref({ path: '/membership', basePath: '/sites/sample-gym-a/live' })).toBe(
      '/sites/sample-gym-a/live/membership'
    );
    expect(
      buildGymSiteHref({
        path: '/about',
        basePath: '/sites/sample-gym-a/modern',
        preview: true,
        template: 'modern',
      })
    ).toBe('/sites/sample-gym-a/modern/about?template=modern');
  });
});

describe('brand colours', () => {
  const colours = [
    '#f97316',
    '#1d4ed8',
    '#8a5a44',
    '#ffff00',
    '#00ff7f',
    '#111111',
    '#ffffff',
    '#777777',
  ];

  it('always derives readable text colours', () => {
    for (const colour of colours) {
      const vars = brandVariables(colour, colour);
      expect(contrastRatio(vars['--gym-primary-ink'], '#ffffff')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(vars['--gym-primary-glow'], '#0b0b0b')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(vars['--gym-on-primary'], vars['--gym-primary'])).toBeGreaterThanOrEqual(
        4.5
      );
    }
  });

  it('keeps colours that already contrast enough', () => {
    expect(adjustForContrast('#1d4ed8', '#ffffff')).toBe('#1d4ed8');
  });

  it('rejects anything that is not a #rrggbb colour', () => {
    for (const bad of ['red', '#fff', 'url(x)', '#f97316;}body{display:none', 'var(--x)', '']) {
      const vars = brandVariables(bad, bad);
      expect(vars['--gym-primary']).toMatch(/^#[0-9a-f]{6}$/);
      expect(Object.values(vars).every((v) => /^#[0-9a-f]{6}$/.test(v))).toBe(true);
    }
  });
});

describe('sample gym sites (backend contract)', () => {
  it('serves only active gyms and only the gym that was asked for', async () => {
    expect(await mockGetGymSite('sample-gym-z')).toBeNull();
    expect(await mockGetGymSite('no-such-gym')).toBeNull();
    const site = await mockGetGymSite('sample-gym-a');
    expect(site?.gym.subdomain).toBe('sample-gym-a');
    expect(site?.branches.every((branch) => branch.id.startsWith('a-'))).toBe(true);
  });

  it('keeps plan validity per branch and no platform packages', async () => {
    const site = (await mockGetGymSite('sample-gym-a'))!;
    const eastOnly = site.plans.find((plan) => plan.name === 'East branch monthly')!;
    expect(eastOnly.validAtAllBranches).toBe(false);
    expect(eastOnly.branchIds).toEqual(['a-2']);
    expect(JSON.stringify(site)).not.toMatch(/platform package|Sample Package/i);
  });
});
