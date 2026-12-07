'use client';

// A gym's website couldn't be loaded (e.g. the backend is unavailable), in a page or in the gym
// frame layout. Placed above the gym layouts so it catches their errors too. Never shows the raw error.
// Error boundaries are client components and can't load the async dictionaries, and importing a
// whole messages file here would ship every page's copy to the browser (and give the dev bundler a
// second copy of the dictionary to keep in sync). Hence these three strings live here.
const t = {
  title: 'This website is temporarily unavailable',
  description: 'Please try again in a moment.',
  retry: 'Try again',
};

export default function GymSiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-zinc-50 px-6 font-sans text-zinc-900">
      <div role="alert" className="max-w-md text-center">
        <h1 className="text-3xl font-bold tracking-tight">{t.title}</h1>
        <p className="mt-3 text-zinc-600">{t.description}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 inline-flex min-h-12 items-center rounded-md bg-zinc-900 px-6 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          {t.retry}
        </button>
      </div>
    </main>
  );
}
