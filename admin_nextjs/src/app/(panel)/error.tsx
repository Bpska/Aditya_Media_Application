'use client';
import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function PanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('Panel error:', error);
  }, [error]);

  return (
    <div className="mx-auto mt-10 max-w-lg rounded-md border border-line bg-white p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-danger-50 text-danger">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-ink">Unable to load dashboard data</h2>
          <p className="mt-1 text-sm text-muted">
            {error.message || 'Could not reach the backend API at http://localhost:5100/api/v1.'}
          </p>
          <p className="mt-2 text-xs text-placeholder">
            Make sure PostgreSQL, Redis, and the NestJS backend (:5100) are running, then try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-amber px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-hover"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      </div>
    </div>
  );
}
