// Shared dark glassmorphic surface and control styles used across authenticated portals.

export const portalGlassPanel =
  'border border-white/20 bg-white/10 text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/15 ring-inset backdrop-blur-md';

export const portalInteractiveCard =
  'focus-visible:outline-brand-400 rounded border border-white/20 bg-white/10 p-5 text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/15 ring-inset backdrop-blur-md motion-safe:transition-colors hover:border-white/35 hover:bg-white/15 focus-visible:outline-2';

/** Condensed uppercase titles matching the platform's public design system. */
export const portalPageTitle =
  'font-heading text-3xl font-semibold tracking-[0.02em] text-white uppercase sm:text-4xl';

export const portalFieldSurface =
  'border border-white/20 bg-black/40 text-white placeholder:text-white/45 [color-scheme:dark] focus-visible:border-brand-400 focus-visible:outline-none motion-safe:transition-colors';

export const portalField = `h-10 text-sm ${portalFieldSurface}`;

export const portalQuietButton =
  'focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 border border-white/20 bg-black/30 px-3.5 text-sm font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 motion-safe:transition-colors';

export const portalPrimaryButton =
  'bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap text-black focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors';
