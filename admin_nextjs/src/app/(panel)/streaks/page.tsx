'use client';
import { useState } from 'react';
import { Flame, Gift, Search, X } from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engBtnPrimary, engInput, stickyTh, TableSkeleton, EmptyState,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { useUrlSearch } from '@/lib/useUrlSearch';
import { api } from '@/lib/client';

type StreakRow = {
  id: string;
  phone: string;
  name: string | null;
  status: string;
  points: number;
  streakCount: number;
  createdAt: string;
};

export default function StreaksPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  useUrlSearch(setSearch, setPage);
  const { data, error, loading, reload } = useList<StreakRow>('admin/streaks', { page, search, status });

  const [rewardTarget, setRewardTarget] = useState<StreakRow | null>(null);
  const [rewardPts, setRewardPts] = useState('50');
  const [rewardReason, setRewardReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  function openRewardModal(u: StreakRow) {
    setRewardTarget(u);
    setRewardPts('50');
    setRewardReason(`Streak reward (${u.streakCount} days)`);
    setErr('');
    setOk('');
  }

  async function submitReward(e: React.FormEvent) {
    e.preventDefault();
    if (!rewardTarget) return;
    const pts = Number(rewardPts);
    if (!pts || Number.isNaN(pts) || pts <= 0) {
      setErr('Enter a positive number of points.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await api(`admin/users/${rewardTarget.id}/points`, {
        method: 'PATCH',
        body: JSON.stringify({
          points: pts,
          reason: rewardReason.trim() || `Streak reward (${rewardTarget.streakCount} days)`,
        }),
      });
      setOk(`Added +${pts} streak reward points to ${rewardTarget.name ?? rewardTarget.phone}.`);
      setRewardTarget(null);
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Application Streaks"
        sub="Daily reading streaks tracked from the mobile application, with one-click streak rewards."
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-placeholder" />
          <input
            className={`${engInput} pl-9`}
            placeholder="Search user name or phone…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className={`${engInput} w-auto`}
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          aria-label="Filter streaks"
        >
          <option value="active">Active streaks (&gt; 0 days)</option>
          <option value="">All app users</option>
        </select>
      </div>

      {ok && <div className="mb-4"><Notice kind="ok">{ok}</Notice></div>}

      <Card className="overflow-x-auto">
        {error ? (
          <div className="p-5"><Notice kind="error">{error}</Notice></div>
        ) : loading && !data ? (
          <table className="w-full">
            <thead>
              <tr>
                <th className={stickyTh}>User</th>
                <th className={stickyTh}>Status</th>
                <th className={`${stickyTh} text-right`}>Current Streak</th>
                <th className={`${stickyTh} text-right`}>Points</th>
                <th className={stickyTh}>Joined</th>
                <th className={`${stickyTh} text-right`}>Streak Reward</th>
              </tr>
            </thead>
            <tbody><TableSkeleton cols={6} /></tbody>
          </table>
        ) : !data?.items.length ? (
          <EmptyState icon={<Flame className="h-6 w-6" />} title="No streaks found" hint="Users build streaks by checking in daily in the mobile app." />
        ) : (
          <table className="w-full min-w-[700px]">
            <thead>
              <tr>
                <th className={stickyTh}>User</th>
                <th className={stickyTh}>Status</th>
                <th className={`${stickyTh} text-right`}>Current Streak</th>
                <th className={`${stickyTh} text-right`}>Points</th>
                <th className={stickyTh}>Joined</th>
                <th className={`${stickyTh} text-right`}>Streak Reward</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u.id} className="border-t border-line hover:bg-subtle/40">
                  <td className={td}>
                    <div className="font-medium text-ink">{u.name ?? 'Unnamed user'}</div>
                    <div className="text-xs text-placeholder">{u.phone}</div>
                  </td>
                  <td className={td}><Status value={u.status} /></td>
                  <td className={`${td} text-right`}>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-text">
                      <Flame className="h-3.5 w-3.5 text-amber" />
                      {u.streakCount} {u.streakCount === 1 ? 'day' : 'days'}
                    </span>
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{u.points.toLocaleString('en-IN')}</td>
                  <td className={`${td} text-xs text-muted`}>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className={`${td} text-right`}>
                    <button
                      type="button"
                      onClick={() => openRewardModal(u)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-amber-50 hover:text-amber-text"
                    >
                      <Gift className="h-3.5 w-3.5 text-amber" />
                      Add Reward
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>

      {rewardTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          role="presentation"
          onClick={() => setRewardTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add streak reward"
            className="liquid-glass w-full max-w-md rounded-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                  <Gift className="h-4 w-4 text-amber" /> Add Streak Reward
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {rewardTarget.name ?? rewardTarget.phone} · {rewardTarget.streakCount} day streak
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRewardTarget(null)}
                className="rounded p-1 text-muted hover:bg-subtle"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitReward} className="space-y-4">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-muted">Quick presets</span>
                <div className="flex flex-wrap gap-2">
                  {['25', '50', '100', '250'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRewardPts(preset)}
                      className={`rounded-md border px-3 py-1 text-xs font-semibold transition-colors ${
                        rewardPts === preset
                          ? 'border-amber bg-amber-50 text-amber-text'
                          : 'border-line bg-white text-muted hover:text-ink'
                      }`}
                    >
                      +{preset} pts
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Bonus points">
                <input
                  type="number"
                  min={1}
                  className={engInput}
                  value={rewardPts}
                  onChange={(e) => setRewardPts(e.target.value)}
                  required
                />
              </Field>
              <Field label="Reason (saved in points ledger & audit log)">
                <input
                  className={engInput}
                  value={rewardReason}
                  onChange={(e) => setRewardReason(e.target.value)}
                  placeholder="Streak milestone reward"
                />
              </Field>
              {err && <Notice kind="error">{err}</Notice>}
              <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
                <Gift className="h-4 w-4" />
                {busy ? 'Adding reward…' : `Award +${rewardPts || 0} points`}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
