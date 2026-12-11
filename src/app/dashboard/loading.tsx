// Mirrors the common page shape (header, stat row, content card) so content doesn't jump when it loads.
export default function DashboardLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 rounded-md bg-stone-200/70" />
      <div className="mt-2 h-4 w-72 max-w-full rounded bg-stone-200/50" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 rounded-xl border border-line bg-white" />
        ))}
      </div>
      <div className="mt-4 h-72 rounded-xl border border-line bg-white" />
    </div>
  );
}
