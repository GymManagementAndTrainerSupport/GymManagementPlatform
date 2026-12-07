import type { Locale } from '@/shared/i18n/config';
import { signOut } from '../actions';

/**
 * Signs out: the backend cancels the refresh token (FR-ACC-03) and the session cookies go.
 * A form, so it works before JavaScript loads.
 */
export function SignOutButton({
  locale,
  label,
  className,
}: {
  locale: Locale;
  label: string;
  className: string;
}) {
  return (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
