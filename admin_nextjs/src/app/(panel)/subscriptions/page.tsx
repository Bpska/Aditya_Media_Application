'use client';
import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Plus } from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Field, Notice, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState } from '@/components/engagement';
import { api } from '@/lib/client';

type Plan = { id: string; code: string; name: string; description: string | null; priceInr: number; durationDays: number; isActive: boolean };
type SubRow = {
  id: string;
  status: string;
  amountInr: number;
  paymentRef: string | null;
  startedAt: string;
  expiresAt: string;
  user: { id: string; name: string | null; phone: string; email: string | null };
  plan: { name: string; code: string };
};

export default function SubscriptionsPage() {
  const [page, setPage] = useState(1);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [items, setItems] = useState<SubRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [priceInr, setPriceInr] = useState('99');
  const [durationDays, setDurationDays] = useState('30');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setErr('');
    api<{ plans: Plan[]; items: SubRow[]; total: number }>(`admin/subscriptions?page=${page}&limit=20`)
      .then((res) => {
        setPlans(res.plans ?? []);
        setItems(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch((e: Error) => setErr(e.message));
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    setBusy(true);
    try {
      await api('admin/subscriptions/plans', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim().toLowerCase(),
          name: name.trim(),
          priceInr: Number(priceInr) || 0,
          durationDays: Number(durationDays) || 30,
        }),
      });
      setCode('');
      setName('');
      setOk('Subscription plan created.');
      load();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function togglePlan(p: Plan) {
    try {
      await api(`admin/subscriptions/plans/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      load();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Subscriptions" sub="Manage Aditya Media membership plans and active mobile subscribers." />
      {err && <div className="mb-4"><Notice kind="error">{err}</Notice></div>}
      {ok && <div className="mb-4"><Notice kind="ok">{ok}</Notice></div>}

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {plans.map((p) => (
          <Card key={p.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">{p.name}</h2>
                <p className="font-mono text-xs text-placeholder">{p.code}</p>
              </div>
              <Status value={p.isActive ? 'active' : 'inactive'} />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-ink">
              ₹{p.priceInr} <span className="text-xs font-normal text-muted">/ {p.durationDays} days</span>
            </p>
            {p.description && <p className="mt-2 text-xs text-muted">{p.description}</p>}
            <button
              type="button"
              onClick={() => togglePlan(p)}
              className="mt-4 rounded-md border border-line px-3 py-1.5 text-xs font-medium text-muted hover:bg-subtle hover:text-ink"
            >
              {p.isActive ? 'Deactivate plan' : 'Activate plan'}
            </button>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">New subscription plan</h2>
          <form onSubmit={createPlan} className="space-y-4">
            <Field label="Plan code">
              <input className={engInput} value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. gold-monthly" required />
            </Field>
            <Field label="Plan name">
              <input className={engInput} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aditya Gold" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price (₹)">
                <input type="number" min={0} className={engInput} value={priceInr} onChange={(e) => setPriceInr(e.target.value)} required />
              </Field>
              <Field label="Duration (days)">
                <input type="number" min={1} className={engInput} value={durationDays} onChange={(e) => setDurationDays(e.target.value)} required />
              </Field>
            </div>
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Creating…' : 'Create plan'}
            </button>
          </form>
        </Card>

        <Card className="overflow-x-auto lg:col-span-2">
          {items === null ? (
            <table className="w-full">
              <thead><tr><th className={stickyTh}>Subscriber</th><th className={stickyTh}>Plan</th><th className={stickyTh}>Amount</th><th className={stickyTh}>Status</th><th className={stickyTh}>Expires</th></tr></thead>
              <tbody><TableSkeleton cols={5} /></tbody>
            </table>
          ) : items.length === 0 ? (
            <EmptyState icon={<CreditCard className="h-6 w-6" />} title="No subscribers yet" hint="Mobile users who subscribe to a plan will appear here." />
          ) : (
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Subscriber</th>
                  <th className={stickyTh}>Plan</th>
                  <th className={`${stickyTh} text-right`}>Amount</th>
                  <th className={stickyTh}>Status</th>
                  <th className={stickyTh}>Expires</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-t border-line hover:bg-subtle/40">
                    <td className={td}>
                      <div className="font-medium text-ink">{s.user.name ?? 'Unnamed user'}</div>
                      <div className="text-xs text-muted">{s.user.phone}</div>
                    </td>
                    <td className={td}>{s.plan.name}</td>
                    <td className={`${td} text-right tabular-nums`}>₹{s.amountInr}</td>
                    <td className={td}><Status value={s.status} /></td>
                    <td className={`${td} text-xs text-muted`}>{new Date(s.expiresAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Pager page={page} limit={20} total={total} onPage={setPage} />
        </Card>
      </div>
    </>
  );
}
