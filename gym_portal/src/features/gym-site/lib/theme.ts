// Turns a gym's brand colours into a small, fixed set of CSS variables. Colours are validated as
// #rrggbb and only ever used as variable values, so no CSS can be injected through them. Text
// colours are derived so that every brand colour stays readable (WCAG AA, 4.5:1).

const HEX = /^#[0-9a-f]{6}$/i;
const FALLBACK_PRIMARY = '#334155';
const FALLBACK_SECONDARY = '#94a3b8';

type Rgb = [number, number, number];

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const mix = (hex: string, target: string, amount: number) => {
  const from = toRgb(hex);
  const to = toRgb(target);
  return toHex(from.map((c, i) => c + (to[i] - c) * amount) as Rgb);
};

/** Black or white text, whichever reads better on `background` (always at least 4.58:1). */
export const readableOn = (background: string) =>
  contrastRatio(background, '#ffffff') >= contrastRatio(background, '#000000')
    ? '#ffffff'
    : '#000000';

/** `color` darkened or lightened just enough to reach `min` contrast against `background`. */
export function adjustForContrast(color: string, background: string, min = 4.5): string {
  if (contrastRatio(color, background) >= min) return color;
  const toward = luminance(background) > 0.5 ? '#000000' : '#ffffff';
  for (let step = 1; step <= 20; step++) {
    const candidate = mix(color, toward, step / 20);
    if (contrastRatio(candidate, background) >= min) return candidate;
  }
  return toward;
}

export const safeColor = (value: string | null | undefined, fallback: string) =>
  value && HEX.test(value) ? value.toLowerCase() : fallback;

/**
 * CSS variables for one gym. Each template uses the ones that fit its own background:
 * `--gym-primary-ink` for text and links on light pages, `--gym-primary-glow` on dark pages.
 */
export function brandVariables(primary: string, secondary: string): Record<string, string> {
  const p = safeColor(primary, FALLBACK_PRIMARY);
  const s = safeColor(secondary, FALLBACK_SECONDARY);
  return {
    '--gym-primary': p,
    '--gym-on-primary': readableOn(p),
    '--gym-secondary': s,
    '--gym-on-secondary': readableOn(s),
    '--gym-primary-ink': adjustForContrast(p, '#ffffff'),
    '--gym-primary-glow': adjustForContrast(p, '#0b0b0b'),
    '--gym-secondary-ink': adjustForContrast(s, '#ffffff'),
  };
}
