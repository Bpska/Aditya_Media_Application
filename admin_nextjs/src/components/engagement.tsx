'use client';
import type { ReactNode } from 'react';

/** Shared styling/helpers for the Polls, Quizzes, Rewards and Notifications pages.
 *  Local to this scope so we don't touch the shared components/form.tsx used by
 *  pages owned by other agents (that file still references the old `brown` tokens). */

export const engInput =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors ' +
  'placeholder:text-placeholder focus:border-amber focus:ring-4 focus:ring-amber-50';

export const engBtnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#00BAF2] to-[#002E9E] px-4 py-2 text-sm font-semibold text-white shadow-sm ' +
  'transition-all hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60';

export const engBtnGhost =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink ' +
  'transition-all hover:bg-subtle active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60';

export const engLabel = 'block text-sm font-medium text-muted';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className={engLabel}>
      {label}
      <div className="mt-1.5 font-normal text-ink">{children}</div>
      {hint && <span className="mt-1 block text-xs font-normal text-placeholder">{hint}</span>}
    </label>
  );
}

export function FieldError({ children }: { children?: string | null }) {
  if (!children) return null;
  return <p role="alert" className="mt-1 text-xs font-medium text-danger">{children}</p>;
}

export function Notice({ kind, children }: { kind: 'error' | 'ok'; children: ReactNode }) {
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-md px-3 py-2 text-sm ${kind === 'error' ? 'bg-danger-50 text-danger' : 'bg-ok-50 text-ok'}`}
    >
      {children}
    </p>
  );
}

export function CharCount({ value, max }: { value: number; max: number }) {
  const over = value > max;
  return <span className={`text-xs ${over ? 'font-semibold text-danger' : 'text-placeholder'}`}>{value}/{max}</span>;
}

/** Icon-button action for table rows — replaces bare text links per the table conventions. */
export function IconAction({
  label, onClick, tone = 'default', children, disabled,
}: {
  label: string;
  onClick: () => void;
  tone?: 'default' | 'danger';
  children: ReactNode;
  disabled?: boolean;
}) {
  const toneCls = tone === 'danger' ? 'text-danger hover:bg-danger-50' : 'text-muted hover:bg-subtle hover:text-ink';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${toneCls}`}
    >
      {children}
    </button>
  );
}

/** Sticky-header wrapper: apply to a <thead> row's cells. */
export const stickyTh =
  'sticky top-0 z-10 bg-surface px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted ' +
  'border-b border-line';

/** Loading skeleton rows matching the final row height of a data table. */
export function TableSkeleton({ rows = 4, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-t border-line">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3">
              <div className="h-4 animate-pulse rounded bg-subtle" style={{ width: c === 0 ? '70%' : '50%' }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Empty state with a simple icon slot, per spec (not just bare text). */
export function EmptyState({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
      {icon && <div className="text-placeholder">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }: { tabs: { key: string; label: string }[]; active: string; onChange: (k: string) => void }) {
  return (
    <div className="mb-6 flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={`relative px-4 py-2.5 text-sm font-medium transition-colors ${
            active === t.key ? 'text-amber-text' : 'text-muted hover:text-ink'
          }`}
        >
          {t.label}
          {active === t.key && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-amber" />}
        </button>
      ))}
    </div>
  );
}
