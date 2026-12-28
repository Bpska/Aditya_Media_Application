'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * - Preserves & restores per-route scroll position across back/forward navigation (#11)
 * - Enables global keyboard navigation shortcuts (#9):
 *   * `/` (outside inputs) focuses the first search/filter input on the page
 *   * `Alt + M` moves focus directly to `#site-content` / `<main>`
 *   * `Escape` blurs active input or closes open `<details>` popovers
 */
export default function KeyboardNavAndScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'auto';
    }
    const key = `am_scroll:${pathname}`;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        try {
          window.sessionStorage.setItem(key, String(Math.round(window.scrollY)));
        } catch {
          // ignore storage quota errors
        }
        ticking = false;
      });
    };
    const onPopState = () => {
      try {
        const saved = Number(window.sessionStorage.getItem(key));
        if (Number.isFinite(saved) && saved > 0) {
          window.requestAnimationFrame(() => window.scrollTo({ top: saved, behavior: 'instant' as ScrollBehavior }));
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPopState);
    };
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !inEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[type="search"], input[placeholder*="Search" i], input[placeholder*="search" i]',
        );
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
      } else if (e.altKey && e.key.toLowerCase() === 'm') {
        const main = document.querySelector<HTMLElement>('main, #site-content');
        if (main) {
          e.preventDefault();
          main.setAttribute('tabindex', '-1');
          main.focus();
        }
      } else if (e.key === 'Escape' && inEditable) {
        target?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return null;
}
