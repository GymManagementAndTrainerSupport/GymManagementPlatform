export function MemberDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading member dashboard" className="py-1 sm:py-2">
      <div className="mb-6 space-y-2">
        <div className="h-6 w-48 animate-pulse rounded bg-white/20" />
        <div className="h-4 w-64 animate-pulse rounded bg-white/10" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded border border-white/20 bg-white/10 p-5 backdrop-blur-md"
          />
        ))}
      </div>

      <div className="mt-8 flex flex-col items-center py-2">
        <div className="h-3.5 w-32 animate-pulse rounded bg-white/15" />
        <div className="mt-6 flex items-center justify-center gap-12 sm:gap-20">
          {[1, 2].map((ring) => (
            <div key={ring} className="flex flex-col items-center">
              <div className="size-[120px] animate-pulse rounded-full border-8 border-white/10 bg-white/5" />
              <div className="mt-2 h-3 w-20 animate-pulse rounded bg-white/15" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
