'use client';
import { useCallback, useState } from 'react';

/**
 * Optimistic UI helper (#26): applies the change instantly, rolls back and reports
 * on failure. `apply` returns an undo function.
 */
export function useOptimisticAction<A extends unknown[]>(
  apply: (...args: A) => () => void,
  commit: (...args: A) => Promise<unknown>,
) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const run = useCallback(
    async (...args: A) => {
      setError(null);
      setPending(true);
      const undo = apply(...args);
      try {
        await commit(...args);
      } catch (e) {
        undo();
        setError(e instanceof Error ? e.message : 'Action failed. Please retry.');
      } finally {
        setPending(false);
      }
    },
    [apply, commit],
  );
  return { run, error, pending };
}
