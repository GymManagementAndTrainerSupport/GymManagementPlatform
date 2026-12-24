import type { SiteTemplateId } from '../../types';

// The join modal follows the website it opens on: same fonts (inherited from SiteFrame), the gym's
// brand colour, and each template's own surfaces, inputs and buttons.

export type JoinTheme = {
  dialog: string;
  /** Dividers and outlines on the dialog surface. */
  line: string;
  title: string;
  heading: string;
  muted: string;
  /** Selectable option (a label wrapping a radio input). */
  option: string;
  label: string;
  input: string;
  error: string;
  alert: string;
  info: string;
  primary: string;
  secondary: string;
  link: string;
  step: { done: string; current: string; upcoming: string };
  /** The member card's outer surface; its top band always uses the brand colour. */
  card: string;
  footer: string;
};

const modernButton =
  'inline-flex min-h-12 items-center justify-center gap-2 px-6 text-sm font-semibold uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition';

const classicButton =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gym-primary-ink disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition';

const boutiqueButton =
  'inline-flex min-h-12 items-center justify-center gap-2 px-6 text-sm tracking-[0.18em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition';

export const joinThemes: Record<SiteTemplateId, JoinTheme> = {
  modern: {
    dialog: 'bg-[#0b0b0b] text-white sm:border sm:border-white/15',
    line: 'border-white/10',
    title: 'font-site-display text-2xl font-bold uppercase italic tracking-tight sm:text-3xl',
    heading: 'font-site-display text-3xl font-bold uppercase italic tracking-tight',
    muted: 'text-white/60',
    option:
      'border border-white/15 bg-[#141414] hover:border-white/40 has-checked:border-gym-primary has-checked:bg-gym-primary/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white',
    label: 'mb-2 block text-sm font-semibold tracking-[0.1em] uppercase',
    input:
      'h-12 w-full border border-white/20 bg-black px-4 text-white placeholder:text-white/35 focus-visible:border-gym-primary-glow focus-visible:outline-none aria-[invalid=true]:border-red-400 [color-scheme:dark]',
    error: 'mt-2 text-sm text-red-300',
    alert: 'border-l-4 border-red-400 bg-red-400/10 px-4 py-3 text-sm',
    info: 'border-l-4 border-gym-primary bg-[#141414] px-4 py-3 text-sm text-white/80',
    primary: `${modernButton} bg-gym-primary text-gym-on-primary hover:brightness-110`,
    secondary: `${modernButton} border border-white/30 text-white hover:border-white`,
    link: 'text-gym-primary-glow underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-white',
    step: {
      done: 'bg-gym-primary text-gym-on-primary',
      current: 'border-2 border-gym-primary-glow text-white',
      upcoming: 'border border-white/25 text-white/50',
    },
    card: 'border border-white/15 bg-[#141414]',
    footer: 'bg-[#0b0b0b]',
  },
  classic: {
    dialog: 'bg-white text-slate-900 sm:rounded-lg sm:shadow-2xl',
    line: 'border-slate-200',
    title: 'font-site-display text-xl font-bold tracking-tight sm:text-2xl',
    heading: 'font-site-display text-2xl font-bold tracking-tight',
    muted: 'text-slate-600',
    option:
      'rounded-md border border-slate-300 bg-white hover:border-slate-400 has-checked:border-gym-primary-ink has-checked:bg-slate-50 has-checked:ring-2 has-checked:ring-gym-primary-ink/20 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gym-primary-ink',
    label: 'mb-1.5 block font-semibold text-slate-800',
    input:
      'h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:border-gym-primary-ink focus-visible:outline-2 focus-visible:outline-gym-primary-ink/30 aria-[invalid=true]:border-red-600',
    error: 'mt-1.5 text-sm text-red-700',
    alert: 'rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800',
    info: 'rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700',
    primary: `${classicButton} bg-gym-primary text-gym-on-primary hover:brightness-95`,
    secondary: `${classicButton} border-2 border-slate-300 text-slate-800 hover:border-slate-400`,
    link: 'font-semibold text-gym-primary-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-gym-primary-ink',
    step: {
      done: 'rounded-full bg-gym-primary text-gym-on-primary',
      current: 'rounded-full border-2 border-gym-primary-ink text-gym-primary-ink',
      upcoming: 'rounded-full border border-slate-300 text-slate-500',
    },
    card: 'rounded-lg border border-slate-200 bg-white shadow-sm',
    footer: 'bg-white sm:rounded-b-lg',
  },
  boutique: {
    dialog: 'bg-[#f6f2ec] text-stone-900 sm:border sm:border-stone-300',
    line: 'border-stone-300',
    title: 'font-site-display text-3xl italic sm:text-4xl',
    heading: 'font-site-display text-4xl italic',
    muted: 'text-stone-600',
    option:
      'border border-stone-300 hover:border-stone-500 has-checked:border-stone-900 has-checked:bg-white/70 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-stone-900',
    label: 'mb-2 block text-xs font-medium tracking-[0.24em] text-stone-600 uppercase',
    input:
      'h-12 w-full border-0 border-b border-stone-400 bg-transparent px-0 text-lg text-stone-900 placeholder:text-stone-400 focus-visible:border-gym-primary-ink focus-visible:outline-none aria-[invalid=true]:border-red-700',
    error: 'mt-2 text-sm text-red-800',
    alert: 'border-l-2 border-red-700 py-1 pl-4 text-sm text-red-800',
    info: 'border-l-2 border-gym-primary-ink py-1 pl-4 text-sm text-stone-700',
    primary: `${boutiqueButton} bg-stone-900 text-white hover:bg-gym-primary hover:text-gym-on-primary`,
    secondary: `${boutiqueButton} border border-stone-400 text-stone-900 hover:border-stone-900`,
    link: 'text-gym-primary-ink underline underline-offset-4 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-current',
    step: {
      done: 'bg-stone-900 text-white',
      current: 'border border-stone-900 text-stone-900',
      upcoming: 'border border-stone-300 text-stone-400',
    },
    card: 'border border-stone-300 bg-white',
    footer: 'bg-[#f6f2ec]',
  },
};
