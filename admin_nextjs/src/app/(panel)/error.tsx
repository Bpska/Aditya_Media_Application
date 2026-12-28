'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function AdminPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin panel error boundary:', error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-lg rounded-2xl border border-line bg-surface p-8 text-center shadow-xs"
    >
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-danger-50 text-danger">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-ink">Unable to render this view</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        {error?.message || 'An unexpected error occurred while loading data from the API.'}
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-lg bg-amber px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    </div>
  );
}
