'use client';
import { type ReactNode, useEffect, useRef } from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';

/* ---------------------------------------------------------------------------
 * Shared styling + small components for the Articles / Categories / Moderation
 * sections. Scoped to these pages only (not shared ui.tsx) so other in-flight
 * work on the rest of the admin app is untouched.
 * Palette follows docs/DESIGN_SPEC_ADMIN_DASHBOARD.md exactly (Tailwind v4
 * stock slate/amber/emerald/red scale).
 * ------------------------------------------------------------------------- */

export const card = 'rounded-lg border border-slate-200 bg-white shadow-sm';

export const thSticky =
  'sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500';
export const thRight = `${thSticky} text-right`;
export const td = 'border-b border-slate-200 px-4 py-3 text-sm text-slate-700';
export const tdRight = `${td} text-right tabular-nums`;

export const inputBase =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 transition-colors ' +
  'focus:border-amber-500 focus:ring-4 focus:ring-amber-100';

export const label = 'block text-sm font-medium text-slate-600';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-white ' +
  'transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60';
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 ' +
  'transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';
export const btnDanger =
  'inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white ' +
  'transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60';

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="mt-1 text-xs font-medium text-red-600">{children}</p>;
}

export function Field({
  label: lbl,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={label}>{lbl}</span>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
      <FieldError>{error}</FieldError>
    </label>
  );
}

const STATUS_STYLE: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-700',
  approved: 'bg-emerald-50 text-emerald-700',
  active: 'bg-emerald-50 text-emerald-700',
  visible: 'bg-emerald-50 text-emerald-700',
  draft: 'bg-slate-100 text-slate-600',
  pending: 'bg-amber-50 text-amber-800',
  scheduled: 'bg-amber-50 text-amber-800',
  archived: 'bg-slate-100 text-slate-500',
  rejected: 'bg-red-50 text-red-700',
  hidden: 'bg-red-50 text-red-700',
  inactive: 'bg-slate-100 text-slate-500',
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS_STYLE[value] ?? 'bg-slate-100 text-slate-600'}`}
    >
      {value}
    </span>
  );
}

export function IconBtn({
  label: lbl,
  onClick,
  children,
  tone = 'default',
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={lbl}
      aria-label={lbl}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-slate-500 transition-colors
        hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40
        ${tone === 'danger' ? 'hover:border-red-200 hover:bg-red-50 hover:text-red-600' : ''}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
        <Inbox size={22} aria-hidden />
      </div>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {hint && <p className="max-w-xs text-sm text-slate-400">{hint}</p>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center" role="alert">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-500">
        <AlertTriangle size={22} aria-hidden />
      </div>
      <p className="text-sm font-medium text-red-600">{message}</p>
    </div>
  );
}

export function SkeletonRows({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="animate-pulse">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className={td}>
              <div className="h-4 rounded bg-slate-100" style={{ width: `${60 + ((r * 7 + c * 13) % 35)}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function AdminPager({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const btn =
    'rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-500">
      <span>{total} total</span>
      <div className="flex items-center gap-2">
        <button className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <span className="text-slate-600">
          Page {page} of {pages}
        </span>
        <button className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-6 mt-6 flex items-center justify-end gap-3 border-t border-slate-200 bg-white/95 px-6 py-4 backdrop-blur">
      {children}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  widthCls = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  widthCls?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`liquid-glass w-full ${widthCls} rounded-md`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  tone = 'default',
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  tone?: 'default' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} widthCls="max-w-sm">
      <div className="text-sm text-slate-600">{body}</div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={btnGhost} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={tone === 'danger' ? btnDanger : btnPrimary} onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
