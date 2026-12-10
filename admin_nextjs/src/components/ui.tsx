export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-md border border-line bg-surface shadow-sm ${className}`}>{children}</section>;
}
export function Stat({
  label, value, hint, trend,
}: {
  label: string;
  value: string | number;
  hint?: string;
  trend?: { direction: 'up' | 'down'; label: string };
}) {
  return (
    <Card className="border-l-2 border-l-amber p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="text-2xl font-bold tabular-nums tracking-tight text-ink">{value}</p>
        {trend && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
              trend.direction === 'up' ? 'bg-ok-50 text-ok' : 'bg-danger-50 text-danger'
            }`}
          >
            {trend.direction === 'up' ? '↑' : '↓'} {trend.label}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}
const PILL: Record<string, string> = {
  published: 'bg-ok-50 text-ok',
  active: 'bg-ok-50 text-ok',
  visible: 'bg-ok-50 text-ok',
  approved: 'bg-ok-50 text-ok',
  draft: 'bg-subtle text-muted',
  archived: 'bg-subtle text-muted',
  inactive: 'bg-subtle text-muted',
  scheduled: 'bg-amber-50 text-amber-text',
  pending: 'bg-amber-50 text-amber-text',
  suspended: 'bg-danger-50 text-danger',
  hidden: 'bg-danger-50 text-danger',
  rejected: 'bg-danger-50 text-danger',
};
export function Status({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${PILL[value] ?? 'bg-subtle text-muted'}`}>
      {value}
    </span>
  );
}
export function Empty({ text }: { text: string }) {
  return <p className="px-5 py-10 text-center text-sm text-muted">{text}</p>;
}
export const th = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted border-b border-line';
export const td = 'px-4 py-3 text-sm text-ink';

export function ConfirmDialog({
  open, title, description, confirmLabel = 'Confirm', tone = 'danger', onConfirm, onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  const confirmCls =
    tone === 'danger'
      ? 'rounded-md bg-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90'
      : 'rounded-md bg-amber px-4 py-2 text-sm font-semibold text-white hover:bg-amber-hover';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="presentation" onClick={onCancel}>
      <div
        role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
        className="liquid-glass w-full max-w-sm rounded-md p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-base font-semibold text-ink">{title}</h2>
        {description && <p className="mt-2 text-sm text-muted">{description}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button className="rounded-md border border-line bg-surface px-4 py-2 text-sm text-muted hover:bg-subtle" onClick={onCancel}>Cancel</button>
          <button className={confirmCls} onClick={onConfirm} autoFocus>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
