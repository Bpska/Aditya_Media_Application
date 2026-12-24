'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, LogOut, Moon, Search, Sun, User as UserIcon } from 'lucide-react';
import { dispatchSearch } from '@/lib/useUrlSearch';
import CommandPalette from './CommandPalette';
import { usePanelAppearance } from './PanelAppearance';
import { PanelClock, PanelTimer, TIMER_STORAGE_KEY } from './PanelTime';
import StaffNoticeBell from './StaffNoticeBell';
import { can } from '@/lib/rbac';

function titleFromPath(path: string) {
  const seg = path.split('/').filter(Boolean)[0] ?? 'overview';
  if (seg === 'images') return 'Image Library';
  if (seg === 'articles') return 'Community & Blogs';
  if (seg === 'opportunities') return 'Auditions';
  if (seg === 'shorts') return 'Community Videos';
  if (seg === 'astrology') return 'Rasi & Panchang';
  return seg.charAt(0).toUpperCase() + seg.slice(1);
}

export default function Topbar({ role }: { role: string }) {
  const path = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState('');
  const [paletteSignal, setPaletteSignal] = useState(0);
  const [helpSignal, setHelpSignal] = useState(0);
  const [dark, setDark] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const title = titleFromPath(path);
  const { appearance } = usePanelAppearance();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('am_theme') === 'dark';
      setDark(saved);
      document.documentElement.classList.toggle('dark', saved);
    } catch {
      // Ignore storage access errors
    }
    function onToggleTheme() {
      toggleTheme();
    }
    window.addEventListener('am:toggle-theme', onToggleTheme);
    return () => window.removeEventListener('am:toggle-theme', onToggleTheme);
  }, []);

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('am_theme', next ? 'dark' : 'light');
      } catch {
        // Ignore
      }
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    const seg = path.split('/').filter(Boolean)[0] ?? 'articles';
    const searchable = ['articles', 'villages', 'users', 'streaks'].includes(seg) ? seg : 'articles';
    const target = term ? `/${searchable}?search=${encodeURIComponent(term)}` : `/${searchable}`;
    router.push(target);
    dispatchSearch(term);
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    try { sessionStorage.removeItem(TIMER_STORAGE_KEY); } catch { /* Storage may be unavailable. */ }
    router.replace('/login');
  }

  return (
    <>
      <header className="panel-topbar liquid-glass top-0 z-30 flex items-center justify-between gap-2 border-x-0 border-t-0 border-b border-line px-3 py-3 sm:gap-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-xs text-placeholder">Admin / <span className="text-muted">{title}</span></p>
          <h1 className="truncate text-lg font-semibold text-ink">{title}</h1>
          {appearance.showClock && <PanelClock />}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <form onSubmit={submitSearch} className="relative hidden min-[1100px]:block">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-placeholder" aria-hidden />
            <input
              ref={searchRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search… ( / )"
              className="w-60 rounded-full border border-line bg-subtle py-2 pl-9 pr-14 text-sm text-ink outline-none focus:border-amber focus:bg-surface focus:ring-2 focus:ring-amber-50"
              aria-label="Search"
            />
            <button
              type="button"
              onClick={() => setPaletteSignal((n) => n + 1)}
              title="Quick search & command palette (Ctrl+K)"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted hover:text-ink"
            >
              Ctrl K
            </button>
          </form>

          <button
            type="button"
            onClick={toggleTheme}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line text-muted transition-colors hover:bg-subtle hover:text-ink"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode (#121212)'}
            title={dark ? 'Light mode (D)' : 'Dark mode #121212 (D)'}
          >
            {dark ? <Sun size={18} className="text-amber" aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>

          <button
            type="button"
            onClick={() => setHelpSignal((n) => n + 1)}
            className="hidden h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted hover:bg-subtle hover:text-ink sm:grid"
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard size={18} aria-hidden />
          </button>

          {appearance.showTimer && <PanelTimer minutes={appearance.timerMinutes} />}
          <StaffNoticeBell canSend={can(role, 'notifications')} />

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-full border border-line px-2 py-1.5 hover:bg-subtle"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="grid h-7 w-7 place-items-center rounded-md bg-subtle text-ink">
                <UserIcon size={16} aria-hidden />
              </span>
              <span className="hidden text-sm font-medium capitalize text-ink min-[700px]:inline">{role}</span>
            </button>
            {menuOpen && (
              <div role="menu" className="liquid-glass absolute right-0 top-full z-10 mt-2 w-44 rounded-md py-1">
                <button
                  role="menuitem"
                  onClick={logout}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-muted hover:bg-subtle"
                >
                  <LogOut size={15} aria-hidden /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <CommandPalette
        role={role}
        onFocusSearch={() => searchRef.current?.focus()}
        openPaletteSignal={paletteSignal}
        openHelpSignal={helpSignal}
      />
    </>
  );
}
