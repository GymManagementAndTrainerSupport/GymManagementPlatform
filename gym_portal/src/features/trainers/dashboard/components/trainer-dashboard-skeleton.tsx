export function TrainerDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading trainer dashboard" className="py-1 sm:py-2">
      <div className="mb-6 space-y-2">
        <div className="h-6 w-48 animate-pulse rounded bg-white/20" />
        <div className="h-4 w-56 animate-pulse rounded bg-white/10" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded border border-white/20 bg-white/10 p-5 backdrop-blur-md"
          />
        ))}
      </div>
    </div>
  );
}
