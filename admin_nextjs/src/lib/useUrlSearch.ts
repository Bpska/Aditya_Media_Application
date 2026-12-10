'use client';
import { useEffect } from 'react';

export const SEARCH_EVENT = 'am:search';

export function dispatchSearch(term: string) {
  window.dispatchEvent(new CustomEvent<string>(SEARCH_EVENT, { detail: term }));
}

/**
 * Syncs a list page's `search` state with `?search=...` on initial mount
 * and whenever the Topbar or Command Palette dispatches an in-page search.
 */
export function useUrlSearch(
  setSearch: (v: string) => void,
  setPage?: (p: number) => void,
) {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('search');
    if (q !== null) {
      setSearch(q);
      setPage?.(1);
    }
    function onSearch(e: Event) {
      const term = (e as CustomEvent<string>).detail ?? '';
      setSearch(term);
      setPage?.(1);
    }
    window.addEventListener(SEARCH_EVENT, onSearch);
    return () => window.removeEventListener(SEARCH_EVENT, onSearch);
  }, [setSearch, setPage]);
}
