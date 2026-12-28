export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" role="status" aria-busy="true" aria-label="Loading">
      <div className="skeleton skeleton-line" style={{ width: '40%', height: '2.2rem' }} />
      <div className="skeleton skeleton-line" style={{ width: '65%' }} />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-white p-3">
            <div className="skeleton skeleton-card" />
            <div className="skeleton skeleton-line mt-4" style={{ width: '80%' }} />
            <div className="skeleton skeleton-line" style={{ width: '55%' }} />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
