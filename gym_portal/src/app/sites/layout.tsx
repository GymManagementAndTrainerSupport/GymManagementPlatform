import '../globals.css';

// Root layout of every gym's own website (separate from the platform's [locale] layout: no
// platform navigation or footer). Reached only through the proxy, which rewrites
// `{gym}.{root domain}/path` to /sites/{gym}/{view}/path. The gym frame is the nested layout.
export default function GymSitesRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
