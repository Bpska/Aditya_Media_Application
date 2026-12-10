'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import { PageHeader, Card, Stat, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Field, Notice, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

type Summary = {
  totalRevenue: number;
  subscriptionRevenue: number;
  insuranceRevenue: number;
  adRevenue: number;
  totalOutflow: number;
  netBalance: number;
  activeSubscribers: number;
};

type TxRow = {
  id: string;
  type: string;
  amountInr: number;
  status: string;
  reference: string | null;
  note: string | null;
  createdAt: string;
  user?: { name: string | null; phone: string } | null;
};

export default function FinancePage() {
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const { data, error, loading, reload } = useList<TxRow>('admin/finance/transactions', { page, status: typeFilter });

  const [type, setType] = useState<'subscription' | 'insurance' | 'ad_revenue' | 'payout' | 'expense'>('ad_revenue');
  const [amountInr, setAmountInr] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSummary = useCallback(() => {
    api<Summary>('admin/finance/summary')
      .then(setSummary)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  async function recordTx(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    setBusy(true);
    try {
      await api('admin/finance/transactions', {
        method: 'POST',
        body: JSON.stringify({
          type,
          amountInr: Number(amountInr),
          reference: reference.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      setAmountInr('');
      setReference('');
      setNote('');
      setOk('Transaction recorded.');
      reload();
      loadSummary();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Finance" sub="Revenue from subscriptions, Jatra Kalyan Bima, ad income, and creator payouts." />

      <div className="mb-6 grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[600px]:grid-cols-1">
        <Stat label="Total revenue" value={`₹${(summary?.totalRevenue ?? 0).toLocaleString('en-IN')}`} />
        <Stat label="Subscriptions" value={`₹${(summary?.subscriptionRevenue ?? 0).toLocaleString('en-IN')}`} hint={`${summary?.activeSubscribers ?? 0} active`} />
        <Stat label="Insurance premiums" value={`₹${(summary?.insuranceRevenue ?? 0).toLocaleString('en-IN')}`} />
        <Stat label="Net balance" value={`₹${(summary?.netBalance ?? 0).toLocaleString('en-IN')}`} hint={`₹${(summary?.totalOutflow ?? 0).toLocaleString('en-IN')} outflows`} />
      </div>

      <div className="mb-4">
        <select className={`${engInput} w-auto`} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} aria-label="Filter type">
          <option value="">All transactions</option>
          <option value="subscription">Subscriptions</option>
          <option value="insurance">Insurance</option>
          <option value="ad_revenue">Ad Revenue</option>
          <option value="payout">Payouts</option>
          <option value="expense">Expenses</option>
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">Record transaction</h2>
          <form onSubmit={recordTx} className="space-y-4">
            <Field label="Type">
              <select className={engInput} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                <option value="ad_revenue">Ad Revenue (+)</option>
                <option value="subscription">Subscription (+)</option>
                <option value="insurance">Insurance (+)</option>
                <option value="payout">Creator Payout (-)</option>
                <option value="expense">Operating Expense (-)</option>
              </select>
            </Field>
            <Field label="Amount (₹)">
              <input type="number" min={1} className={engInput} value={amountInr} onChange={(e) => setAmountInr(e.target.value)} required />
            </Field>
            <Field label="Reference (optional)">
              <input className={engInput} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="INV-2026-01" />
            </Field>
            <Field label="Note (optional)">
              <input className={engInput} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Details…" />
            </Field>
            {err && <Notice kind="error">{err}</Notice>}
            {ok && <Notice kind="ok">{ok}</Notice>}
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Saving…' : 'Record entry'}
            </button>
          </form>
        </Card>

        <Card className="overflow-x-auto lg:col-span-2">
          {error ? (
            <div className="p-5"><Notice kind="error">{error}</Notice></div>
          ) : loading && !data ? (
            <table className="w-full">
              <thead><tr><th className={stickyTh}>Reference</th><th className={stickyTh}>Type</th><th className={`${stickyTh} text-right`}>Amount</th><th className={stickyTh}>Status</th><th className={stickyTh}>Date</th></tr></thead>
              <tbody><TableSkeleton cols={5} /></tbody>
            </table>
          ) : !data?.items.length ? (
            <EmptyState icon={<Wallet className="h-6 w-6" />} title="No financial transactions yet" hint="Subscription payments and manual finance entries will appear here." />
          ) : (
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Reference</th>
                  <th className={stickyTh}>Type</th>
                  <th className={`${stickyTh} text-right`}>Amount</th>
                  <th className={stickyTh}>Status</th>
                  <th className={stickyTh}>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((tx) => (
                  <tr key={tx.id} className="border-t border-line hover:bg-subtle/40">
                    <td className={td}>
                      <div className="font-mono text-xs font-semibold text-ink">{tx.reference ?? tx.id.slice(0, 8)}</div>
                      <div className="text-xs text-muted">{tx.note ?? tx.user?.name ?? tx.user?.phone ?? '—'}</div>
                    </td>
                    <td className={`${td} capitalize`}>{tx.type.replace('_', ' ')}</td>
                    <td className={`${td} text-right font-semibold tabular-nums ${tx.type === 'payout' || tx.type === 'expense' ? 'text-danger' : 'text-ok'}`}>
                      {tx.type === 'payout' || tx.type === 'expense' ? '-' : '+'}₹{tx.amountInr.toLocaleString('en-IN')}
                    </td>
                    <td className={td}><Status value={tx.status === 'completed' ? 'active' : tx.status} /></td>
                    <td className={`${td} text-xs text-muted`}>{new Date(tx.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
        </Card>
      </div>
    </>
  );
}
