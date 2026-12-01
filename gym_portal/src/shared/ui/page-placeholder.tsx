// Temporary placeholder for pages that are not built yet.
export function PagePlaceholder({ title }: { title: string }) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-zinc-500">Coming soon.</p>
    </div>
  );
}
