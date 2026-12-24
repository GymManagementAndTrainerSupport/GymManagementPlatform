import { AuthBrandPanel } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { platformFontVariables } from '@/shared/ui/platform-fonts';

// Sign in, choose gym and role, password recovery: the platform's look, branding beside the
// form on wide screens, the form first on small ones. No site navigation.
export default async function AuthLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const dictionary = await getDictionary(locale);
  return (
    <div
      className={`${platformFontVariables} font-display flex flex-1 flex-col bg-black text-white antialiased lg:grid lg:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]`}
    >
      <AuthBrandPanel
        locale={locale}
        t={dictionary.auth}
        homeLabel={dictionary.public.nav.brandHomeLabel}
      />
      <main
        id="main-content"
        className="flex flex-1 flex-col px-5 py-10 sm:px-10 lg:min-h-dvh lg:px-16 lg:py-14"
      >
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
          {children}
        </div>
      </main>
    </div>
  );
}
