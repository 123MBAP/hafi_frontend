/**
 * Grey placeholder cards shown while a list of orders loads, shaped like the real cards
 * so the page doesn't jump when data arrives.
 */
export default function OrderListSkeleton({ count = 3, label = 'Loading orders' }: { count?: number; label?: string }) {
  return (
    <div className="space-y-5" role="status" aria-label={label}>
      {/* Tab row */}
      <div className="flex flex-wrap gap-2 pb-2 animate-pulse">
        {[96, 128, 112].map(w => (
          <div key={w} className="h-8 rounded-lg bg-gray-200 dark:bg-zinc-800" style={{ width: w }} />
        ))}
      </div>

      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 shadow-sm animate-pulse"
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="h-4 w-40 rounded bg-gray-200 dark:bg-zinc-800" />
            <div className="h-5 w-20 rounded-full bg-gray-200 dark:bg-zinc-800" />
          </div>
          <div className="h-3 w-32 rounded bg-gray-200 dark:bg-zinc-800 mb-4" />
          <div className="flex gap-3">
            <div className="h-14 w-14 rounded-lg bg-gray-200 dark:bg-zinc-800 shrink-0" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-3 w-2/3 rounded bg-gray-200 dark:bg-zinc-800" />
              <div className="h-3 w-1/3 rounded bg-gray-200 dark:bg-zinc-800" />
            </div>
          </div>
          <div className="mt-4 h-9 w-full max-w-xs rounded-xl bg-gray-200 dark:bg-zinc-800" />
        </div>
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}
