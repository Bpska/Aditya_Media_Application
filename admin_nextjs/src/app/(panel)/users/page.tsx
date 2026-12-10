'use client';
import { useState } from 'react';
import { Search, Coins, Ban, RotateCcw, Users as UsersIcon, Eye, X } from 'lucide-react';
import { PageHeader, Card, Status, ConfirmDialog, th, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Notice, TableSkeleton, EmptyState } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { useUrlSearch } from '@/lib/useUrlSearch';
import { api } from '@/lib/client';

type Row = {
  id: string;
  phone: string;
  email: string | null;
  name: string | null;
  languagePref: string;
  darkThemeEnabled: boolean;
  nightModeEnabled: boolean;
  notificationsEnabled: boolean;
  role: string;
  status: string;
  points: number;
  streakCount: number;
  lastCheckIn: string | null;
  myRasi: string | null;
  referralCode: string | null;
  createdAt: string;
  myVillage: {
    id: string;
    name: string;
    district: string;
    pin: string | null;
    block: string | null;
    policeStation: string | null;
  } | null;
  _count?: {
    referrals: number;
    comments: number;
    bookmarks: number;
    insurancePolicies: number;
  };
};

const LANG: Record<string, string> = { od: 'Odia', en: 'English', hi: 'Hindi' };
const input = 'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-amber focus:ring-4 focus:ring-amber-50';

export default function Users() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  useUrlSearch(setSearch, setPage);
  const [confirmUser, setConfirmUser] = useState<Row | null>(null);
  const [selected, setSelected] = useState<Row | null>(null);
  const { data, error, loading, reload } = useList<Row>('admin/users', { page, search, status });

  async function toggle(u: Row) {
    const next = u.status === 'suspended' ? 'active' : 'suspended';
    try {
      await api(`admin/users/${u.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
      reload();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setConfirmUser(null);
    }
  }
  function requestToggle(u: Row) {
    if (u.status === 'suspended') { toggle(u); return; }
    setConfirmUser(u);
  }
  async function adjust(u: Row) {
    const v = prompt(`Points to add (negative to remove) for ${u.name ?? u.phone}:`);
    if (!v || Number.isNaN(Number(v))) return;
    const reason = prompt('Reason (for the audit log):') || 'Manual adjustment';
    try {
      await api(`admin/users/${u.id}/points`, { method: 'PATCH', body: JSON.stringify({ points: Number(v), reason }) });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Registered Users" sub="All mobile-registered users, profile details, village, language, and account actions" />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-placeholder" aria-hidden />
          <input
            className={`${input} w-full pl-9`}
            placeholder="Search phone, name or email"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className={input} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option>
        </select>
      </div>
      <Card className="overflow-x-auto">
        {error ? (
          <div className="p-5"><Notice kind="error">{error}</Notice></div>
        ) : loading && !data ? (
          <table className="w-full min-w-[1000px]">
            <thead><tr><th className={th}>Name</th><th className={th}>Phone &amp; Email</th><th className={th}>Village / District</th><th className={th}>Lang &amp; Rasi</th><th className={th}>Status</th><th className={`${th} text-right`}>Points</th><th className={`${th} text-right`}>Streak</th><th className={th}>Joined</th><th className={th}>Actions</th></tr></thead>
            <tbody><TableSkeleton cols={9} /></tbody>
          </table>
        ) : !data?.items.length ? (
          <EmptyState icon={<UsersIcon className="h-6 w-6" />} title="No users match your search" hint="Clear the search filter or switch account status to view all app users." />
        ) : (
          <table className="w-full min-w-[1000px]">
            <thead>
              <tr>
                <th className={th}>Name</th>
                <th className={th}>Phone &amp; Email</th>
                <th className={th}>Village / District</th>
                <th className={th}>Lang &amp; Rasi</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Points</th>
                <th className={`${th} text-right`}>Streak</th>
                <th className={th}>Joined</th>
                <th className={th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u.id} className="border-t border-line hover:bg-subtle/40">
                  <td className={td}>
                    <div className="font-medium text-ink">{u.name ?? 'Unnamed user'}</div>
                    <div className="text-xs capitalize text-muted">{u.role}</div>
                  </td>
                  <td className={td}>
                    <div className="font-medium text-ink">{u.phone}</div>
                    <div className="text-xs text-muted">{u.email ?? 'No email added'}</div>
                  </td>
                  <td className={td}>
                    {u.myVillage ? (
                      <div>
                        <div className="text-ink">{u.myVillage.name}</div>
                        <div className="text-xs text-muted">{u.myVillage.district}{u.myVillage.pin ? ` · ${u.myVillage.pin}` : ''}</div>
                      </div>
                    ) : <span className="text-placeholder">—</span>}
                  </td>
                  <td className={td}>
                    <div className="text-ink">{LANG[u.languagePref] ?? u.languagePref}</div>
                    <div className="text-xs text-muted">{u.myRasi ?? 'No rasi set'}</div>
                  </td>
                  <td className={td}><Status value={u.status} /></td>
                  <td className={`${td} text-right tabular-nums`}>{u.points.toLocaleString('en-IN')}</td>
                  <td className={`${td} text-right tabular-nums`}>{u.streakCount}d</td>
                  <td className={`${td} whitespace-nowrap text-xs text-muted`}>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className={td}>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setSelected(u)}
                        title="View all user details"
                        aria-label="View all user details"
                        className="rounded p-1.5 text-muted hover:bg-subtle hover:text-ink"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjust(u)}
                        title="Adjust points"
                        aria-label="Adjust points"
                        className="rounded p-1.5 text-muted hover:bg-subtle hover:text-ink"
                      >
                        <Coins size={15} />
                      </button>
                      {u.role === 'user' && (
                        <button
                          type="button"
                          onClick={() => requestToggle(u)}
                          title={u.status === 'suspended' ? 'Restore account' : 'Suspend account'}
                          aria-label={u.status === 'suspended' ? 'Restore account' : 'Suspend account'}
                          className={`rounded p-1.5 hover:bg-subtle ${u.status === 'suspended' ? 'text-ok' : 'text-danger'}`}
                        >
                          {u.status === 'suspended' ? <RotateCcw size={15} /> : <Ban size={15} />}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="presentation" onClick={() => setSelected(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="User registration details"
            className="liquid-glass w-full max-w-lg rounded-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-line pb-3">
              <div>
                <h2 className="text-base font-semibold text-ink">{selected.name ?? 'Unnamed user'}</h2>
                <p className="text-xs text-muted">{selected.phone}{selected.email ? ` · ${selected.email}` : ''}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded p-1 text-muted hover:bg-subtle" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div><dt className="text-xs text-muted">User ID</dt><dd className="font-mono text-xs text-ink">{selected.id}</dd></div>
              <div><dt className="text-xs text-muted">Role / Status</dt><dd className="capitalize text-ink">{selected.role} · {selected.status}</dd></div>
              <div><dt className="text-xs text-muted">Language</dt><dd className="text-ink">{LANG[selected.languagePref] ?? selected.languagePref}</dd></div>
              <div><dt className="text-xs text-muted">Dark mode</dt><dd>{selected.darkThemeEnabled ? 'On' : 'Off'}</dd></div>
              <div><dt className="text-xs text-muted">Quiet hours</dt><dd>{selected.nightModeEnabled ? 'On' : 'Off'}</dd></div>
              <div><dt className="text-xs text-muted">Push alerts</dt><dd>{selected.notificationsEnabled ? 'On' : 'Off'}</dd></div>
              <div><dt className="text-xs text-muted">Rasi</dt><dd className="text-ink">{selected.myRasi ?? '—'}</dd></div>
              <div><dt className="text-xs text-muted">Village</dt><dd className="text-ink">{selected.myVillage ? `${selected.myVillage.name}, ${selected.myVillage.district}` : '—'}</dd></div>
              <div><dt className="text-xs text-muted">PIN / Block / PS</dt><dd className="text-ink">{selected.myVillage ? [selected.myVillage.pin, selected.myVillage.block, selected.myVillage.policeStation].filter(Boolean).join(' · ') || '—' : '—'}</dd></div>
              <div><dt className="text-xs text-muted">Points / Streak</dt><dd className="tabular-nums text-ink">{selected.points.toLocaleString('en-IN')} pts · {selected.streakCount} days</dd></div>
              <div><dt className="text-xs text-muted">Referral Code</dt><dd className="font-mono text-xs text-ink">{selected.referralCode ?? '—'}</dd></div>
              <div><dt className="text-xs text-muted">Activity</dt><dd className="text-ink">{selected._count?.referrals ?? 0} referrals · {selected._count?.comments ?? 0} comments · {selected._count?.bookmarks ?? 0} bookmarks</dd></div>
              <div><dt className="text-xs text-muted">Insurance Policies</dt><dd className="text-ink">{selected._count?.insurancePolicies ?? 0}</dd></div>
              <div><dt className="text-xs text-muted">Last Check-In</dt><dd className="text-ink">{selected.lastCheckIn ? new Date(selected.lastCheckIn).toLocaleString('en-IN') : '—'}</dd></div>
              <div><dt className="text-xs text-muted">Registered On</dt><dd className="text-ink">{new Date(selected.createdAt).toLocaleString('en-IN')}</dd></div>
            </dl>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmUser}
        title={`Suspend ${confirmUser?.name ?? confirmUser?.phone}?`}
        description="They will be signed out and unable to log in until restored. This is recorded in the audit log."
        confirmLabel="Suspend"
        onCancel={() => setConfirmUser(null)}
        onConfirm={() => confirmUser && toggle(confirmUser)}
      />
    </>
  );
}
