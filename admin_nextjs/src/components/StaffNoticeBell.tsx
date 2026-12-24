'use client';

import Link from 'next/link';
import { Bell, Check } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';

export const STAFF_NOTICE_EVENT = 'am:staff-notices';
type Notice = { id: string; title: string; body: string; createdAt: string };
type Inbox = { items: Notice[]; unread: number };
const formatDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export default function StaffNoticeBell({ canSend }: { canSend: boolean }) {
  const [open, setOpen] = useState(false);
  const [inbox, setInbox] = useState<Inbox>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const next = await api<Inbox>('admin/staff-notices', { signal: controller.signal, cache: 'no-store' });
      if (!controller.signal.aborted) {
        setInbox(next);
        setError('');
      }
    } catch (err) {
      if (!controller.signal.aborted) setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') void load();
    }
    const interval = window.setInterval(refreshWhenVisible, 25_000);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener(STAFF_NOTICE_EVENT, load);
    return () => {
      request.current?.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener(STAFF_NOTICE_EVENT, load);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  async function markRead(id?: string) {
    setBusy(true);
    try {
      const result = await api<{ count: number }>(id ? `admin/staff-notices/${id}/read` : 'admin/staff-notices/read', { method: 'PATCH' });
      setInbox((previous) => previous && {
        items: id ? previous.items.filter((item) => item.id !== id) : [],
        unread: Math.max(0, previous.unread - result.count),
      });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const unread = inbox?.unread ?? 0;
  return (
    <div className="relative" ref={root}>
      <button type="button" ref={trigger} className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted hover:bg-subtle hover:text-ink"
        aria-label={unread ? `Staff notifications, ${unread} unread` : 'Staff notifications'} title="Staff notifications"
        aria-expanded={open} aria-controls={open ? 'staff-notice-inbox' : undefined}
        onClick={() => { if (!open) void load(); setOpen(!open); }}>
        <Bell size={18} aria-hidden />
        {unread > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <section id="staff-notice-inbox" aria-label="Staff notifications" className="absolute -right-12 z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-xl sm:right-0">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">Staff notifications</h2>
            {unread > 0 && <button type="button" disabled={busy} className="text-xs font-semibold text-amber-text hover:underline" onClick={() => void markRead()}>Mark all read</button>}
          </div>
          {error && <p role="alert" className="px-4 py-3 text-xs text-danger">{error}</p>}
          <div className="max-h-80 overflow-y-auto">
            {inbox?.items.length ? (
              <ul className="divide-y divide-line">
                {inbox.items.map((item) => (
                  <li key={item.id} className="flex items-start gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <p className="text-sm font-semibold text-ink">{item.title}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.body}</p>
                      <time className="mt-2 block text-[11px] text-placeholder" dateTime={item.createdAt}>{formatDate.format(new Date(item.createdAt))} IST</time>
                    </div>
                    <button type="button" disabled={busy} title="Mark read" aria-label={`Mark ${item.title} as read`} onClick={() => void markRead(item.id)}
                      className="rounded-md border border-line p-1.5 text-muted hover:bg-subtle"><Check size={16} aria-hidden /></button>
                  </li>
                ))}
              </ul>
            ) : !error && <p className="px-4 py-4 text-sm text-muted">{inbox ? 'No unread staff notifications.' : 'Loading notifications…'}</p>}
          </div>
          {canSend && <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-sm font-semibold text-amber-text hover:bg-subtle">Send a notification</Link>}
        </section>
      )}
    </div>
  );
}
