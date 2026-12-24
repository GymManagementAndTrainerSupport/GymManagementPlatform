// Shared button look. Returns class names so it works on <Link>, <a> and <button> alike.
// Square-ish corners, bold uppercase labels: follows the public site design inspiration.
type ButtonVariant = 'primary' | 'outline' | 'brandOutline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded font-bold uppercase tracking-[0.1em] whitespace-nowrap ' +
  'motion-safe:transition-colors motion-safe:duration-200 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ' +
  'disabled:pointer-events-none disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-400 text-black hover:bg-brand-300',
  outline: 'border border-white/40 text-white hover:border-white hover:bg-white hover:text-black',
  brandOutline: 'border border-brand-400 text-brand-400 hover:bg-brand-400 hover:text-black',
  ghost: 'text-white/80 hover:bg-white/5 hover:text-white',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-10 px-5 text-xs',
  md: 'h-11 px-6 text-xs',
  lg: 'h-[52px] px-8 text-[13px]',
};

export function buttonClassName({
  variant = 'primary',
  size = 'md',
  className = '',
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}
