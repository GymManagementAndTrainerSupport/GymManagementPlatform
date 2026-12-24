import { SignOutButton } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { AppShell, type NavItem } from '@/shared/layout/app-shell';

const nav: NavItem[] = [
  { href: 'dashboard', label: 'Dashboard' },
  { href: 'clients', label: 'Clients' },
  { href: 'workout-plans', label: 'Workout plans' },
  { href: 'diet-plans', label: 'Diet plans' },
  { href: 'schedule', label: 'Schedule' },
  { href: 'messages', label: 'Messages' },
];

export default async function TrainerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const t = (await getDictionary(locale)).auth;
  // The proxy lets only a signed-in session whose role opens this portal through
  // (features/auth/lib/guard); the backend authorizes every request.
  return (
    <AppShell
      title="Trainer"
      basePath={`/${locale}/trainer`}
      nav={nav}
      footer={
        <SignOutButton
          locale={locale}
          label={t.signOut}
          className="w-full rounded px-2 py-1 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
        />
      }
    >
      {children}
    </AppShell>
  );
}
