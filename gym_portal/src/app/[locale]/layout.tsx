import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Geist, Geist_Mono } from 'next/font/google';
import { Suspense } from 'react';
import { isLocale, locales } from '@/shared/i18n/config';
import { platformFontVariables } from '@/shared/ui/platform-fonts';
import '../globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  // Absolute base for canonical and Open Graph URLs. Set NEXT_PUBLIC_SITE_URL in each environment.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: 'Gym Management & Trainer Support Platform',
  description: 'Manage gyms, trainers and members in one place.',
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  modal,
  params,
}: Readonly<{
  children: React.ReactNode;
  /**
   * Modal routes over the current page (Register Your Gym), see @modal. The slot lives here, not
   * in the (public) group: Next requires every page under [locale] to match it.
   */
  modal: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-[Arial,Helvetica,sans-serif] text-[#171717] dark:bg-[#0a0a0a] dark:text-[#ededed]">
        {children}
        {/* Modal routes load their own data; the boundary keeps them from holding up any page. */}
        <Suspense fallback={null}>
          <div className={`${platformFontVariables} contents`}>{modal}</div>
        </Suspense>
      </body>
    </html>
  );
}
