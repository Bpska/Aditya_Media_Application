'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, Stat, th, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engInput, engBtnPrimary, engBtnGhost, stickyTh, TableSkeleton, EmptyState, IconAction, Tabs,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import { Gift, Package, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';

type Person = { id?: string; name?: string | null; phone?: string; points?: number; streakCount?: number; count?: number };
type Summary = { totalPoints: number; users: number; referralsMade: number; top: Person[]; referrers: Person[] };
type Ledger = { id: string; delta: number; reason: string; createdAt: string; user: { name: string | null; phone: string } };
type Reward = { id: string; title: string; description: string | null; costPoints: number; stock: number; isActive: boolean; _count: { redemptions: number } };
type Redemption = { id: string; pointsPaid: number; createdAt: string; fulfilledAt: string | null; reward: { title: string }; user: { name: string | null; phone: string } };

const blankReward = { title: '', description: '', costPoints: 100, stock: 0, isActive: true };

export default function Rewards() {
  const [tab, setTab] = useState('overview');
  return (
    <>
      <PageHeader title="Rewards" sub="Points economy, redeemable catalog and redemption history." />
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[{ key: 'overview', label: 'Overview' }, { key: 'catalog', label: 'Catalog' }, { key: 'redemptions', label: 'Redemptions' }]}
      />
      {tab === 'overview' && <Overview />}
      {tab === 'catalog' && <Catalog />}
      {tab === 'redemptions' && <Redemptions />}
    </>
  );
}

function Overview() {
  const [s, setS] = useState<Summary | null>(null);
  const [err, setErr] = useState('');
  const [page, setPage] = useState(1);
  const [referrerPts, setReferrerPts] = useState(50);
  const [newUserPts, setNewUserPts] = useState(25);
  const [savingPts, setSavingPts] = useState(false);
  const [ptsNotice, setPtsNotice] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const ledger = useList<Ledger>('admin/rewards/ledger', { page });
  useEffect(() => {
    api<Summary>('admin/rewards/summary').then(setS).catch((e) => setErr(e.message));
    api<{ items?: { key: string; value: unknown }[]; data?: { key: string; value: unknown }[] }>('admin/settings')
      .then((res) => {
        const list = res?.items ?? res?.data ?? [];
        const refVal = list.find((r) => r.key === 'points.referrer')?.value;
        const newVal = list.find((r) => r.key === 'points.newUser')?.value;
        if (typeof refVal === 'number') setReferrerPts(refVal);
        if (typeof newVal === 'number') setNewUserPts(newVal);
      })
      .catch(() => {});
  }, []);

  async function saveReferralPoints(e: React.FormEvent) {
    e.preventDefault();
    setSavingPts(true);
    setPtsNotice(null);
    try {
      await Promise.all([
        api('admin/settings/points.referrer', {
          method: 'PUT',
          body: JSON.stringify({ value: Math.max(0, Math.min(10000, Math.round(Number(referrerPts) || 0))) }),
        }),
        api('admin/settings/points.newUser', {
          method: 'PUT',
          body: JSON.stringify({ value: Math.max(0, Math.min(10000, Math.round(Number(newUserPts) || 0))) }),
        }),
      ]);
      setPtsNotice({ k: 'ok', t: 'Referral point values updated.' });
    } catch (ex) {
      setPtsNotice({ k: 'error', t: (ex as Error).message });
    } finally {
      setSavingPts(false);
    }
  }
  const who = (p: Person) => p.name || p.phone || '—';

  return (
    <>
      {err && <p role="alert" className="mb-4 text-sm text-danger">{err}</p>}
      <div className="grid grid-cols-3 gap-4 max-[800px]:grid-cols-1">
        <Stat label="Points in circulation" value={(s?.totalPoints ?? 0).toLocaleString('en-IN')} />
        <Stat label="Users with points" value={s?.users ?? 0} />
        <Stat label="Referrals made" value={s?.referralsMade ?? 0} />
      </div>
      <Card className="mt-6 p-5">
        <h2 className="text-sm font-semibold text-ink">Referral Point Control</h2>
        <p className="mt-0.5 text-xs text-muted">Configure points awarded dynamically to referrers and newly invited users.</p>
        {ptsNotice && <div className="mt-3"><Notice kind={ptsNotice.k}>{ptsNotice.t}</Notice></div>}
        <form onSubmit={saveReferralPoints} className="mt-4 grid grid-cols-3 items-end gap-4 max-[800px]:grid-cols-1">
          <Field label="Referrer Bonus Points">
            <input
              type="number"
              min={0}
              max={10000}
              className={engInput}
              value={referrerPts}
              onChange={(e) => setReferrerPts(Number(e.target.value))}
            />
          </Field>
          <Field label="New User Welcome Points">
            <input
              type="number"
              min={0}
              max={10000}
              className={engInput}
              value={newUserPts}
              onChange={(e) => setNewUserPts(Number(e.target.value))}
            />
          </Field>
          <div>
            <button type="submit" disabled={savingPts} className={engBtnPrimary}>
              {savingPts ? 'Saving…' : 'Save Referral Points'}
            </button>
          </div>
        </form>
      </Card>
      <div className="mt-6 grid grid-cols-2 gap-4 max-[1100px]:grid-cols-1">
        <Card>
          <h2 className="px-5 pt-5 text-sm font-semibold text-ink">Top earners</h2>
          {!s?.top.length ? <EmptyState title="No data yet." /> : (
            <table className="mt-2 w-full"><thead><tr><th className={th}>User</th><th className={`${th} text-right`}>Points</th><th className={`${th} text-right`}>Streak</th></tr></thead>
              <tbody>{s.top.map((p) => <tr key={p.id} className="border-t border-line"><td className={td}>{who(p)}</td><td className={`${td} text-right tabular-nums`}>{p.points}</td><td className={`${td} text-right tabular-nums`}>{p.streakCount}</td></tr>)}</tbody></table>
          )}
        </Card>
        <Card>
          <h2 className="px-5 pt-5 text-sm font-semibold text-ink">Top referrers</h2>
          {!s?.referrers.length ? <EmptyState title="No referrals yet." /> : (
            <table className="mt-2 w-full"><thead><tr><th className={th}>User</th><th className={`${th} text-right`}>Invited</th></tr></thead>
              <tbody>{s.referrers.map((p, i) => <tr key={p.id ?? i} className="border-t border-line"><td className={td}>{who(p)}</td><td className={`${td} text-right tabular-nums`}>{p.count}</td></tr>)}</tbody></table>
          )}
        </Card>
      </div>
      <Card className="mt-6 max-h-[50vh] overflow-auto">
        <h2 className="sticky top-0 z-10 bg-surface px-5 pt-5 pb-2 text-sm font-semibold text-ink">Points ledger</h2>
        <table className="w-full min-w-[560px]">
          <thead><tr><th className={stickyTh}>When</th><th className={stickyTh}>User</th><th className={stickyTh}>Reason</th><th className={`${stickyTh} text-right`}>Change</th></tr></thead>
          <tbody>
            {ledger.loading && !ledger.data ? <TableSkeleton rows={4} /> : !ledger.data?.items.length ? (
              <tr><td colSpan={4}><EmptyState icon={<Receipt size={28} />} title="No entries yet." /></td></tr>
            ) : ledger.data.items.map((l) => (
              <tr key={l.id} className="border-t border-line">
                <td className={`${td} whitespace-nowrap`}>{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                <td className={td}>{l.user.name ?? l.user.phone}</td>
                <td className={td}>{l.reason}</td>
                <td className={`${td} text-right tabular-nums ${l.delta < 0 ? 'text-danger' : 'text-ok'}`}>{l.delta > 0 ? '+' : ''}{l.delta}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {ledger.data && <Pager page={page} limit={ledger.data.limit} total={ledger.data.total} onPage={setPage} />}
      </Card>
    </>
  );
}

function Catalog() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<Reward>('admin/rewards/catalog', { page });
  const [f, setF] = useState(blankReward);
  const [editId, setEditId] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const body = JSON.stringify({ title: f.title, description: f.description || undefined, costPoints: Number(f.costPoints), stock: Number(f.stock), isActive: f.isActive });
    try {
      if (editId) await api(`admin/rewards/catalog/${editId}`, { method: 'PATCH', body });
      else await api('admin/rewards/catalog', { method: 'POST', body });
      setF(blankReward); setEditId(null); reload();
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }
  const edit = (r: Reward) => { setEditId(r.id); setF({ title: r.title, description: r.description ?? '', costPoints: r.costPoints, stock: r.stock, isActive: r.isActive }); };
  async function del(r: Reward) {
    if (confirm(`Retire "${r.title}" from the catalog? Users will no longer be able to redeem it.`)) {
      await api(`admin/rewards/catalog/${r.id}`, { method: 'DELETE' }).then(reload).catch((e) => alert(e.message));
    }
  }

  return (
    <div className="grid grid-cols-3 gap-6 max-[1100px]:grid-cols-1">
      <Card className="col-span-2 max-h-[65vh] overflow-auto max-[1100px]:col-span-1">
        <table className="w-full min-w-[640px]">
          <thead><tr><th className={stickyTh}>Reward</th><th className={`${stickyTh} text-right`}>Cost</th><th className={`${stickyTh} text-right`}>Stock</th><th className={`${stickyTh} text-right`}>Redeemed</th><th className={stickyTh}>State</th><th className={`${stickyTh} text-right`}>Action</th></tr></thead>
          <tbody>
            {error ? (
              <tr><td colSpan={6} className="p-5 text-sm text-danger" role="alert">{error}</td></tr>
            ) : loading && !data ? (
              <TableSkeleton rows={4} cols={6} />
            ) : !data?.items.length ? (
              <tr><td colSpan={6}><EmptyState icon={<Gift size={28} />} title="No rewards in the catalog yet." hint="Add one on the right so users have something to redeem points for." /></td></tr>
            ) : (
              data.items.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className={td}><div className="font-medium text-ink">{r.title}</div>{r.description && <div className="mt-0.5 text-xs text-muted">{r.description}</div>}</td>
                  <td className={`${td} text-right tabular-nums`}>{r.costPoints}</td>
                  <td className={`${td} text-right tabular-nums`}>{r.stock}</td>
                  <td className={`${td} text-right tabular-nums`}>{r._count.redemptions}</td>
                  <td className={td}>
                    <span className={`inline-flex items-center gap-1.5 text-sm ${r.isActive ? 'text-ok' : 'text-muted'}`}>
                      <span className={`h-2 w-2 rounded-full ${r.isActive ? 'bg-ok' : 'bg-muted'}`} aria-hidden />{r.isActive ? 'Active' : 'Retired'}
                    </span>
                  </td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <IconAction label="Edit reward" onClick={() => edit(r)}><Pencil size={16} /></IconAction>
                    {r.isActive && <IconAction label="Retire reward" tone="danger" onClick={() => del(r)}><Trash2 size={16} /></IconAction>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>
      <Card className="h-fit p-5">
        <h2 className="mb-4 text-sm font-semibold text-ink">{editId ? 'Edit reward' : 'New reward'}</h2>
        <form onSubmit={save} className="space-y-4">
          <Field label="Title"><input className={engInput} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required maxLength={150} /></Field>
          <Field label="Description (optional)"><textarea className={engInput} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cost (points)"><input type="number" min={1} className={engInput} value={f.costPoints} onChange={(e) => setF({ ...f, costPoints: Number(e.target.value) })} required /></Field>
            <Field label="Stock"><input type="number" min={0} className={engInput} value={f.stock} onChange={(e) => setF({ ...f, stock: Number(e.target.value) })} required /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="accent-amber-500" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active (visible to users)
          </label>
          <div className="sticky bottom-0 -mx-5 -mb-5 flex gap-2 border-t border-line bg-surface px-5 py-4">
            <button className={`${engBtnPrimary} flex-1`} disabled={busy}>
              {busy ? 'Saving…' : editId ? 'Save changes' : (<><Plus size={16} /> Add reward</>)}
            </button>
            {editId && <button type="button" className={engBtnGhost} onClick={() => { setEditId(null); setF(blankReward); }}>Cancel</button>}
          </div>
          {err && <Notice kind="error">{err}</Notice>}
        </form>
      </Card>
    </div>
  );
}

function Redemptions() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<Redemption>('admin/rewards/redemptions', { page });
  const [pending, setPending] = useState<string | null>(null);
  const [fulfilled, setFulfilled] = useState<string[]>([]);
  const [updateError, setUpdateError] = useState('');

  async function fulfill(redemption: Redemption) {
    if (pending || !confirm(`Mark "${redemption.reward.title}" as delivered?`)) return;
    setPending(redemption.id);
    setUpdateError('');
    try {
      await api(`admin/rewards/redemptions/${redemption.id}/fulfill`, { method: 'PATCH' });
      setFulfilled((ids) => [...ids, redemption.id]);
      reload();
    } catch (error) {
      setUpdateError((error as Error).message);
    } finally {
      setPending(null);
    }
  }
  return (
    <Card className="max-h-[70vh] overflow-auto">
      {updateError && <div className="p-4"><Notice kind="error">{updateError}</Notice></div>}
      <table className="w-full min-w-[690px]">
        <thead><tr><th className={stickyTh}>Redeemed</th><th className={stickyTh}>User</th><th className={stickyTh}>Reward</th><th className={`${stickyTh} text-right`}>Points paid</th><th className={stickyTh}>Fulfillment</th></tr></thead>
        <tbody>
          {error ? (
            <tr><td colSpan={5} className="p-5 text-sm text-danger" role="alert">{error}</td></tr>
          ) : loading && !data ? (
            <TableSkeleton rows={4} cols={5} />
          ) : !data?.items.length ? (
            <tr><td colSpan={5}><EmptyState icon={<Package size={28} />} title="No redemptions yet." hint="Claims appear here after a member spends points in the app." /></td></tr>
          ) : (
            data.items.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className={`${td} whitespace-nowrap`}>{new Date(r.createdAt).toLocaleString('en-IN')}</td>
                <td className={td}>{r.user.name ?? r.user.phone}</td>
                <td className={td}>{r.reward.title}</td>
                <td className={`${td} text-right tabular-nums`}>{r.pointsPaid}</td>
                <td className={td}>
                  {r.fulfilledAt || fulfilled.includes(r.id) ? (
                    <span className="text-ok">Fulfilled</span>
                  ) : (
                    <button className={engBtnGhost} disabled={pending !== null} onClick={() => fulfill(r)}>
                      {pending === r.id ? 'Saving...' : 'Mark fulfilled'}
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
    </Card>
  );
}
