import { Clock } from 'lucide-react';
import { Empty } from './ui';

type Activity = { id: string; actor: string; action: string; entity: string; createdAt: string };

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function RecentActivity({ items }: { items: Activity[] }) {
  if (!items.length) return <Empty text="No recent activity yet." />;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a.id} className="flex items-start gap-3 px-5 py-3">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-subtle text-muted">
            <Clock size={14} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-ink">
              <span className="font-medium">{a.actor}</span>{' '}
              <span className="text-muted">
                {a.action} {a.entity}
              </span>
            </p>
          </div>
          <span className="shrink-0 text-xs text-placeholder">{timeAgo(a.createdAt)}</span>
        </li>
      ))}
    </ul>
  );
}
