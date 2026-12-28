export default function Loading() {
  return (
    <div className="p-6" role="status" aria-busy="true" aria-label="Loading">
      <div className="skeleton skeleton-line" style={{ width: '30%', height: '2rem' }} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '6.5rem' }} />
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '2.75rem' }} />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
