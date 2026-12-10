'use client';
import { useState } from 'react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Field, Notice, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState, IconAction } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import { BarChart3, Pause, Play, Plus, Trash2 } from 'lucide-react';

type Poll = { id: string; question: string; isActive: boolean; closesAt: string | null; options: { id: string; label: string; _count: { votes: number } }[] };

export default function Polls() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<Poll>('admin/polls', { page });
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState(['', '']);
  const [closes, setCloses] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api('admin/polls', {
        method: 'POST',
        body: JSON.stringify({ question: q, options: opts.filter(Boolean), closesAt: closes ? new Date(closes).toISOString() : undefined }),
      });
      setQ(''); setOpts(['', '']); setCloses(''); reload();
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }
  async function toggle(p: Poll) {
    await api(`admin/polls/${p.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !p.isActive }) }).then(reload).catch((e) => alert(e.message));
  }
  async function del(p: Poll) {
    if (confirm(`Delete "${p.question}" and all its votes? This can't be undone.`)) {
      await api(`admin/polls/${p.id}`, { method: 'DELETE' }).then(reload).catch((e) => alert(e.message));
    }
  }

  return (
    <>
      <PageHeader title="Polls" sub="Questions shown on the app home. Results update live as users vote." />
      <div className="grid grid-cols-3 gap-6 max-[1100px]:grid-cols-1">
        <Card className="col-span-2 max-h-[70vh] overflow-auto max-[1100px]:col-span-1">
          {error ? (
            <p role="alert" className="p-5 text-sm text-danger">{error}</p>
          ) : (
            <table className="w-full min-w-[560px]">
              <thead><tr><th className={stickyTh}>Question and live results</th><th className={stickyTh}>State</th><th className={`${stickyTh} text-right`}>Action</th></tr></thead>
              <tbody>
                {loading && !data ? (
                  <TableSkeleton rows={4} cols={3} />
                ) : !data?.items.length ? (
                  <tr><td colSpan={3}><EmptyState icon={<BarChart3 size={28} />} title="No polls yet." hint="Create one on the right to see it on the app home." /></td></tr>
                ) : (
                  data.items.map((p) => {
                    const total = p.options.reduce((a, o) => a + o._count.votes, 0);
                    return (
                      <tr key={p.id} className="border-t border-line align-top">
                        <td className={td}>
                          <div className="font-medium text-ink">{p.question}</div>
                          <ul className="mt-2.5 space-y-2">
                            {p.options.map((o) => {
                              const pct = total ? Math.round((o._count.votes / total) * 100) : 0;
                              return (
                                <li key={o.id} className="text-xs">
                                  <div className="flex justify-between text-muted"><span className="text-ink">{o.label}</span><span className="tabular-nums">{o._count.votes} · {pct}%</span></div>
                                  <div className="mt-1 h-1.5 rounded-full bg-subtle"><div className="h-1.5 rounded-full bg-amber transition-all" style={{ width: `${pct}%` }} /></div>
                                </li>
                              );
                            })}
                          </ul>
                        </td>
                        <td className={td}><Status value={p.isActive ? 'active' : 'archived'} /></td>
                        <td className={`${td} whitespace-nowrap text-right`}>
                          <IconAction label={p.isActive ? 'Close poll' : 'Reopen poll'} onClick={() => toggle(p)}>{p.isActive ? <Pause size={16} /> : <Play size={16} />}</IconAction>
                          <IconAction label="Delete poll" tone="danger" onClick={() => del(p)}><Trash2 size={16} /></IconAction>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
          {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
        </Card>
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">New poll</h2>
          <form onSubmit={create} className="space-y-4">
            <Field label="Question"><input className={engInput} value={q} onChange={(e) => setQ(e.target.value)} required maxLength={300} /></Field>
            {opts.map((o, i) => (
              <Field key={i} label={`Option ${i + 1}`}>
                <input className={engInput} value={o} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))} required={i < 2} />
              </Field>
            ))}
            {opts.length < 8 && (
              <button type="button" onClick={() => setOpts([...opts, ''])} className="inline-flex items-center gap-1 text-sm font-medium text-amber-text hover:underline">
                <Plus size={14} /> Add option
              </button>
            )}
            <Field label="Closes at (optional)"><input type="datetime-local" className={engInput} value={closes} onChange={(e) => setCloses(e.target.value)} /></Field>
            <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface px-5 py-4">
              <button className={`${engBtnPrimary} w-full`} disabled={busy}>{busy ? 'Creating…' : 'Create poll'}</button>
            </div>
            {err && <Notice kind="error">{err}</Notice>}
          </form>
        </Card>
      </div>
    </>
  );
}
