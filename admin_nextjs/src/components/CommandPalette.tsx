'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command, Keyboard, Search, X } from 'lucide-react';
import { can, type Area } from '@/lib/rbac';
import { dispatchSearch } from '@/lib/useUrlSearch';

type NavCommand = {
  id: string;
  label: string;
  href: string;
  area: Area;
  shortcut: string;
  keywords?: string;
};

const NAV_COMMANDS: NavCommand[] = [
  { id: 'overview', label: 'Overview', href: '/overview', area: 'overview', shortcut: 'G O', keywords: 'dashboard home stats' },
  { id: 'articles', label: 'Articles', href: '/articles', area: 'articles', shortcut: 'G A', keywords: 'news posts' },
  { id: 'new-article', label: 'New Article', href: '/articles/new', area: 'articles', shortcut: '', keywords: 'create write post' },
  { id: 'moderation', label: 'Moderation', href: '/moderation', area: 'moderation', shortcut: 'G M', keywords: 'comments reports' },
  { id: 'villages', label: 'Villages', href: '/villages', area: 'villages', shortcut: 'G V', keywords: 'pin directory corrections' },
  { id: 'events', label: 'Events', href: '/events', area: 'events', shortcut: 'G E', keywords: 'jatra mela calendar' },
  { id: 'astrology', label: 'Astrology', href: '/astrology', area: 'astrology', shortcut: '', keywords: 'panchang rasi' },
  { id: 'polls', label: 'Polls', href: '/polls', area: 'polls', shortcut: 'G P', keywords: 'vote survey' },
  { id: 'quizzes', label: 'Quizzes', href: '/quizzes', area: 'quizzes', shortcut: 'G Q', keywords: 'daily quiz' },
  { id: 'rewards', label: 'Rewards', href: '/rewards', area: 'rewards', shortcut: '', keywords: 'points redeem' },
  { id: 'shorts', label: 'Shorts', href: '/shorts', area: 'shorts', shortcut: 'G S', keywords: 'jatra video reels' },
  { id: 'troupes', label: 'Troupes', href: '/troupes', area: 'troupes', shortcut: 'G T', keywords: 'jatra party' },
  { id: 'notifications', label: 'Notifications', href: '/notifications', area: 'notifications', shortcut: 'G N', keywords: 'push broadcast' },
  { id: 'streaks', label: 'Application Streaks', href: '/streaks', area: 'streaks', shortcut: 'G R', keywords: 'daily streak users' },
  { id: 'staff', label: 'Staff Management', href: '/staff', area: 'staff', shortcut: 'G F', keywords: 'roles editors admins' },
  { id: 'users', label: 'Users', href: '/users', area: 'users', shortcut: 'G U', keywords: 'accounts members' },
  { id: 'subscriptions', label: 'Subscriptions', href: '/subscriptions', area: 'subscriptions', shortcut: 'G B', keywords: 'plans billing' },
  { id: 'finance', label: 'Finance & Ledger', href: '/finance', area: 'finance', shortcut: 'G Y', keywords: 'revenue payouts' },
  { id: 'insurance', label: 'Insurance & KYC', href: '/insurance', area: 'insurance', shortcut: 'G I', keywords: 'bima policy kyc aadhaar' },
  { id: 'legal', label: 'Legal Pages', href: '/legal', area: 'legal', shortcut: 'G L', keywords: 'privacy terms' },
  { id: 'settings', label: 'Settings', href: '/settings', area: 'settings', shortcut: 'G ,', keywords: 'config audit' },
];

const SEARCH_TARGETS: { label: string; href: string; area: Area }[] = [
  { label: 'Articles', href: '/articles', area: 'articles' },
  { label: 'Villages', href: '/villages', area: 'villages' },
  { label: 'Users', href: '/users', area: 'users' },
  { label: 'Troupes', href: '/troupes', area: 'troupes' },
  { label: 'Streaks', href: '/streaks', area: 'streaks' },
];

const CHORD_MAP: Record<string, { href: string; area: Area }> = {
  o: { href: '/overview', area: 'overview' },
  a: { href: '/articles', area: 'articles' },
  m: { href: '/moderation', area: 'moderation' },
  v: { href: '/villages', area: 'villages' },
  e: { href: '/events', area: 'events' },
  p: { href: '/polls', area: 'polls' },
  q: { href: '/quizzes', area: 'quizzes' },
  s: { href: '/shorts', area: 'shorts' },
  t: { href: '/troupes', area: 'troupes' },
  n: { href: '/notifications', area: 'notifications' },
  r: { href: '/streaks', area: 'streaks' },
  u: { href: '/users', area: 'users' },
  b: { href: '/subscriptions', area: 'subscriptions' },
  y: { href: '/finance', area: 'finance' },
  i: { href: '/insurance', area: 'insurance' },
  l: { href: '/legal', area: 'legal' },
  f: { href: '/staff', area: 'staff' },
  ',': { href: '/settings', area: 'settings' },
};

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export default function CommandPalette({
  role,
  onFocusSearch,
  openPaletteSignal,
  openHelpSignal,
}: {
  role: string;
  onFocusSearch: () => void;
  openPaletteSignal: number;
  openHelpSignal: number;
}) {
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const gPressedAt = useRef<number>(0);

  useEffect(() => {
    if (openPaletteSignal > 0) {
      setHelpOpen(false);
      setPaletteOpen(true);
    }
  }, [openPaletteSignal]);

  useEffect(() => {
    if (openHelpSignal > 0) {
      setPaletteOpen(false);
      setHelpOpen(true);
    }
  }, [openHelpSignal]);

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [paletteOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setHelpOpen(false);
        setPaletteOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        if (paletteOpen) { setPaletteOpen(false); return; }
        if (helpOpen) { setHelpOpen(false); return; }
      }

      if (paletteOpen || helpOpen || isTypingTarget(e.target)) return;

      if (e.key === '/') {
        e.preventDefault();
        onFocusSearch();
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }

      if (e.key === '[' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        window.dispatchEvent(new Event('am:toggle-sidebar-lock'));
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'd' && !e.ctrlKey && !e.metaKey && !e.altKey && Date.now() - gPressedAt.current >= 800) {
        e.preventDefault();
        window.dispatchEvent(new Event('am:toggle-theme'));
        return;
      }
      if (key === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        gPressedAt.current = Date.now();
        return;
      }

      if (Date.now() - gPressedAt.current < 800 && key in CHORD_MAP) {
        gPressedAt.current = 0;
        const target = CHORD_MAP[key];
        if (can(role, target.area)) {
          e.preventDefault();
          router.push(target.href);
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOpen, onFocusSearch, paletteOpen, role, router]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navs = NAV_COMMANDS.filter((c) => can(role, c.area))
      .filter((c) => !q || c.label.toLowerCase().includes(q) || (c.keywords?.includes(q) ?? false))
      .map((c) => ({
        id: c.id,
        label: c.label,
        hint: 'Go to page',
        shortcut: c.shortcut,
        run: () => router.push(c.href),
      }));

    if (!q) return navs;

    const searches = SEARCH_TARGETS.filter((s) => can(role, s.area)).map((s) => ({
      id: `search-${s.href}`,
      label: `Search ${s.label} for "${query.trim()}"`,
      hint: 'Filter list',
      shortcut: 'Enter',
      run: () => {
        const term = query.trim();
        router.push(`${s.href}?search=${encodeURIComponent(term)}`);
        dispatchSearch(term);
      },
    }));

    return [...searches, ...navs];
  }, [query, role, router]);

  function onPaletteKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      items[activeIdx].run();
      setPaletteOpen(false);
    }
  }

  return (
    <>
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 px-4 pt-20"
          role="presentation"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick search and navigation"
            className="liquid-glass w-full max-w-lg overflow-hidden rounded-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <Search className="h-4 w-4 text-placeholder" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setActiveIdx(0); }}
                onKeyDown={onPaletteKeyDown}
                placeholder="Jump to a section or search articles, villages, users…"
                className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-placeholder"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded p-1 text-muted hover:bg-subtle"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="max-h-80 overflow-y-auto py-1">
              {items.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-muted">No matching pages.</li>
              ) : (
                items.map((item, idx) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => { item.run(); setPaletteOpen(false); }}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm ${
                        idx === activeIdx ? 'bg-amber-50 text-amber-text' : 'text-ink hover:bg-subtle'
                      }`}
                    >
                      <div>
                        <span className="font-medium">{item.label}</span>
                        <span className="ml-2 text-xs text-placeholder">{item.hint}</span>
                      </div>
                      {item.shortcut && (
                        <kbd className="rounded border border-line bg-page px-1.5 py-0.5 font-mono text-[11px] text-muted">
                          {item.shortcut}
                        </kbd>
                      )}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}

      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          role="presentation"
          onClick={() => setHelpOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            className="liquid-glass w-full max-w-md rounded-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <Keyboard className="h-4 w-4 text-amber" /> Keyboard Shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded p-1 text-muted hover:bg-subtle"
                aria-label="Close shortcuts"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              {[
                ['Ctrl + K / ⌘ + K', 'Open quick search & command palette'],
                ['/', 'Focus Topbar search'],
                ['?', 'Show keyboard shortcuts'],
                ['D', 'Toggle Dark Mode (#121212)'],
                ['[', 'Lock / Auto-hide Sidebar'],
                ['Esc', 'Close modal or palette'],
                ['G then O', 'Go to Overview'],
                ['G then A', 'Go to Articles'],
                ['G then V', 'Go to Villages'],
                ['G then E', 'Go to Events'],
                ['G then S', 'Go to Shorts'],
                ['G then B', 'Go to Subscriptions'],
                ['G then Y', 'Go to Finance'],
                ['G then I', 'Go to Insurance'],
                ['G then R', 'Go to Application Streaks'],
                ['G then U', 'Go to Users'],
                ['G then F', 'Go to Staff Management'],
                ['G then L', 'Go to Legal Pages'],
                ['G then ,', 'Go to Settings'],
              ].map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between border-b border-line/60 py-1.5 last:border-b-0">
                  <span className="text-muted">{desc}</span>
                  <kbd className="inline-flex items-center gap-1 rounded border border-line bg-page px-2 py-0.5 font-mono text-xs text-ink">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-placeholder">
              <Command className="h-3.5 w-3.5" /> Tip: Press Ctrl+K from anywhere to search or jump between pages.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
