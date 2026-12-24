'use client';

import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { engBtnGhost, engBtnPrimary } from './engagement';

const zone = 'Asia/Kolkata';
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: zone });
const clockFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: zone });
export const TIMER_STORAGE_KEY = 'am_panel_countdown';

export function PanelClock() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);
  return now ? (
    <time dateTime={now.toISOString()} className="mt-0.5 block text-[11px] tabular-nums text-muted sm:text-xs">
      {dateFormat.format(now)} · {clockFormat.format(now)} IST
    </time>
  ) : null;
}

type Countdown = { deadline: number | null; remaining: number };

function timerLabel(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function PanelTimer({ minutes }: { minutes: number }) {
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    try {
      const saved = JSON.parse(sessionStorage.getItem(TIMER_STORAGE_KEY) ?? 'null') as Countdown | null;
      if (saved && Number.isFinite(saved.remaining) && saved.remaining >= 0 &&
        (saved.deadline === null || Number.isFinite(saved.deadline))) setCountdown(saved);
    } catch {
      // Countdown still works when session storage is unavailable.
    }
  }, []);
  const deadline = countdown?.deadline;
  const remaining = deadline ? Math.max(0, deadline - now) : (countdown?.remaining ?? minutes * 60_000);
  const finished = !!countdown && remaining === 0;
  const running = !!deadline && !finished;

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [running]);

  function save(next: Countdown | null) {
    setCountdown(next);
    try {
      if (next) sessionStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(next));
      else sessionStorage.removeItem(TIMER_STORAGE_KEY);
    } catch {
      // The in-memory timer remains usable.
    }
  }
  function toggle() {
    const timestamp = Date.now();
    setNow(timestamp);
    if (running && deadline) save({ deadline: null, remaining: Math.max(0, deadline - timestamp) });
    else {
      const duration = finished ? minutes * 60_000 : remaining;
      save({ deadline: timestamp + duration, remaining: duration });
    }
  }

  return (
    <details className="relative">
      <summary className={`flex h-9 min-w-9 cursor-pointer list-none items-center justify-center gap-1 rounded-full border border-line px-2 text-xs font-semibold tabular-nums hover:bg-subtle [&::-webkit-details-marker]:hidden ${finished ? 'text-danger' : 'text-muted'}`}
        aria-label="Countdown timer" title="Countdown timer">
        <Timer size={17} aria-hidden />
        {countdown && <span>{timerLabel(Math.ceil(remaining / 1000))}</span>}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-52 space-y-3 rounded-xl border border-line bg-surface p-4 shadow-xl">
        <p className="text-sm font-semibold text-ink">Countdown timer</p>
        <p className="font-mono text-3xl tabular-nums text-ink">{timerLabel(Math.ceil(remaining / 1000))}</p>
        <p role="status" className="text-xs text-muted">{finished ? 'Time is up.' : ''}</p>
        <div className="flex gap-2">
          <button type="button" className={engBtnPrimary} onClick={toggle}>
            {running ? 'Pause' : countdown && !finished ? 'Resume' : 'Start'}
          </button>
          <button type="button" className={engBtnGhost} disabled={!countdown} onClick={() => save(null)}>Reset</button>
        </div>
      </div>
      {finished && <span role="status" className="sr-only">Countdown timer finished.</span>}
    </details>
  );
}
