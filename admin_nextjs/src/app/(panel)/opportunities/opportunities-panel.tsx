'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import { Field, Notice, engInput, engBtnPrimary, engBtnGhost, stickyTh } from '@/components/engagement';
import Pager from '@/components/Pager';
import { api } from '@/lib/client';
import { useList } from '@/lib/useList';

type Opportunity = {
  id: string; type: 'audition' | 'casting'; title: string; location: string; description: string;
  eligibility: string; deadline: string; imageUrl: string | null; status: 'draft' | 'published' | 'archived';
};
type Application = {
  id: string; status: string; statement: string; opportunity: { title: string };
  user: { id: string; name: string | null; phone?: string | null }; createdAt: string;
};
type History = { id: string; createdAt: string; meta: { previous: string; status: string; note: string } };

export default function OpportunitiesPanel({ canReview }: { canReview: boolean }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Opportunity | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [auditionsOpen, setAuditionsOpen] = useState(true);
  const [toggleBusy, setToggleBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const list = useList<Opportunity>('admin/opportunities', { page, status, search });

  useEffect(() => {
    api<Record<string, unknown>>('admin/settings')
      .then((s) => {
        if (s && s['auditions.open'] === false) setAuditionsOpen(false);
      })
      .catch(() => {});
  }, []);

  async function toggleGlobalAuditions() {
    const next = !auditionsOpen;
    setToggleBusy(true);
    setError('');
    try {
      await api('admin/settings/auditions.open', {
        method: 'PUT',
        body: JSON.stringify({ value: next }),
      });
      setAuditionsOpen(next);
      setNotice(next ? 'Auditions are now OPEN for users.' : 'Auditions are now CLOSED.');
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setToggleBusy(false);
    }
  }

  async function toggleRowStatus(row: Opportunity) {
    const nextStatus = row.status === 'published' ? 'archived' : 'published';
    setBusy(true);
    setError('');
    try {
      await api(`admin/opportunities/${row.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice(nextStatus === 'published' ? `Opened "${row.title}".` : `Closed "${row.title}".`);
      await list.reload();
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function open(row: Opportunity | null) {
    setEditing(row);
    setFormVersion((n) => n + 1);
    setError('');
    setNotice('');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const deadline = new Date(String(form.get('deadline')) + 'Z');
    if (!Number.isFinite(deadline.valueOf())) {
      setError('Enter a valid UTC deadline.');
      return;
    }
    const body = { ...Object.fromEntries(form), deadline: deadline.toISOString(), imageUrl: form.get('imageUrl') || null };
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api(editing ? 'admin/opportunities/' + editing.id : 'admin/opportunities', {
        method: editing ? 'PATCH' : 'POST', body: JSON.stringify(body),
      });
      open(null);
      setNotice('Opportunity saved.');
      await list.reload();
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Auditions" sub="Publish auditions, control open/closed state, and review user submissions." />
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-ink">Audition Applications</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${auditionsOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
              {auditionsOpen ? 'OPEN (ON)' : 'CLOSED (OFF)'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {auditionsOpen ? 'Users can view open auditions and submit applications in the app.' : 'Audition form is closed in the app until you turn it back on.'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleGlobalAuditions}
          disabled={toggleBusy}
          className={auditionsOpen ? 'rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50' : engBtnPrimary}
        >
          {toggleBusy ? 'Updating…' : auditionsOpen ? 'Close Auditions (Turn Off)' : 'Open Auditions (Turn On)'}
        </button>
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">{editing ? 'Edit opportunity' : 'New opportunity'}</h2>
            {editing && <button type="button" className={engBtnGhost} onClick={() => open(null)}>Cancel</button>}
          </div>
          <form key={formVersion} onSubmit={save} className="space-y-4">
            <Field label="Title"><input className={engInput} name="title" defaultValue={editing?.title} maxLength={160} required /></Field>
            <Field label="Type">
              <select className={engInput} name="type" defaultValue={editing?.type ?? 'audition'}>
                <option value="audition">Audition</option><option value="casting">Casting</option>
              </select>
            </Field>
            <Field label="Location"><input className={engInput} name="location" defaultValue={editing?.location} maxLength={160} required /></Field>
            <Field label="Description"><textarea className={engInput} name="description" rows={4} defaultValue={editing?.description} maxLength={6000} required /></Field>
            <Field label="Eligibility"><textarea className={engInput} name="eligibility" rows={2} defaultValue={editing?.eligibility} maxLength={2000} required /></Field>
            <Field label="Application deadline (UTC)">
              <input type="datetime-local" className={engInput} name="deadline" defaultValue={editing?.deadline.slice(0, 16)} required />
            </Field>
            <Field label="Artwork URL"><input className={engInput} type="url" name="imageUrl" defaultValue={editing?.imageUrl ?? ''} maxLength={2048} /></Field>
            <Field label="Publication status">
              <select className={engInput} name="status" defaultValue={editing?.status ?? 'draft'}>
                <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
              </select>
            </Field>
            {error && <Notice kind="error">{error}</Notice>}
            {notice && <Notice kind="ok">{notice}</Notice>}
            <button className={engBtnPrimary} disabled={busy}>{busy ? 'Saving…' : 'Save opportunity'}</button>
          </form>
        </Card>
        <Card className="h-fit overflow-x-auto lg:col-span-2">
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            <Field label="Search title or location">
              <input className={engInput} value={search} maxLength={100} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
            </Field>
            <Field label="Publication status">
              <select className={engInput} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                <option value="">All</option><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
              </select>
            </Field>
          </div>
          {list.error && <div className="p-4"><Notice kind="error">{list.error}</Notice><button className={engBtnGhost} onClick={list.reload}>Retry</button></div>}
          {list.loading ? <p className="p-4">Loading opportunities…</p> : !list.error && (
            list.data?.items.length ? (
              <table className="w-full min-w-[500px]">
                <thead><tr><th className={stickyTh}>Title</th><th className={stickyTh}>Deadline</th><th className={stickyTh}>Status</th><th className={stickyTh}>Actions</th></tr></thead>
                <tbody>{list.data.items.map((row) => (
                  <tr key={row.id} className="border-t border-line">
                    <td className={td}>{row.title}<div className="text-sm text-muted">{row.type} · {row.location}</div></td>
                    <td className={td}>{new Date(row.deadline).toLocaleString()}</td>
                    <td className={td}><Status value={row.status} /></td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <button type="button" className={engBtnGhost} disabled={busy} onClick={() => toggleRowStatus(row)}>
                          {row.status === 'published' ? 'Close' : 'Open'}
                        </button>
                        <button type="button" className={engBtnGhost} onClick={() => open(row)}>Edit</button>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <p className="p-4">No matching opportunities.</p>
          )}
          {list.data && <Pager page={page} limit={list.data.limit} total={list.data.total} onPage={setPage} />}
        </Card>
      </div>
      {canReview && <Applications />}
    </>
  );
}

function Applications() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Application | null>(null);
  const [history, setHistory] = useState<History[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const queue = useList<Application>('admin/opportunities/applications', { page, status });

  async function open(row: Application) {
    setSelected(row);
    setHistory([]);
    setError('');
    setBusy(true);
    try {
      setHistory(await api<History[]>('admin/opportunities/applications/' + row.id + '/history'));
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const updated = await api<{ status: string }>('admin/opportunities/applications/' + selected.id, {
        method: 'PATCH', body: JSON.stringify(body),
      });
      await Promise.all([open({ ...selected, status: updated.status }), queue.reload()]);
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-6 overflow-x-auto">
      <div className="grid items-end gap-4 p-5 sm:grid-cols-2">
        <h2 className="text-lg font-semibold">Casting applications</h2>
        <Field label="Application status">
          <select className={engInput} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All</option><option value="submitted">Submitted</option><option value="reviewing">Reviewing</option>
            <option value="accepted">Accepted</option><option value="declined">Declined</option>
          </select>
        </Field>
      </div>
      {queue.error && <div className="p-4"><Notice kind="error">{queue.error}</Notice><button className={engBtnGhost} onClick={queue.reload}>Retry</button></div>}
      {queue.loading ? <p className="p-4">Loading applications…</p> : !queue.error && (
        queue.data?.items.length ? (
          <table className="w-full min-w-[480px]">
            <thead><tr><th className={stickyTh}>Applicant</th><th className={stickyTh}>Opportunity</th><th className={stickyTh}>Status</th><th className={stickyTh}>Actions</th></tr></thead>
            <tbody>{queue.data.items.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className={td}>
                  <div className="font-medium">{row.user.name || row.user.id}</div>
                  {row.user.phone && <div className="text-xs text-muted">{row.user.phone}</div>}
                </td>
                <td className={td}>{row.opportunity.title}</td>
                <td className={td}><Status value={row.status} /></td>
                <td className={td}><button disabled={busy} type="button" className={engBtnGhost} onClick={() => open(row)}>Review</button></td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="p-4">No matching applications.</p>
      )}
      {queue.data && <Pager page={page} limit={queue.data.limit} total={queue.data.total} onPage={setPage} />}
      {selected && (
        <section className="space-y-3 border-t border-line p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">{selected.opportunity.title} · {selected.user.name || selected.user.id}</h3>
            <button type="button" className={engBtnGhost} disabled={busy} onClick={() => setSelected(null)}>Close</button>
          </div>
          <Status value={selected.status} />
          <p className="whitespace-pre-wrap break-words text-sm">{selected.statement}</p>
          {error && <Notice kind="error">{error}</Notice>}
          {['submitted', 'reviewing'].includes(selected.status) && (
            <form key={selected.id + selected.status} onSubmit={review} className="grid gap-3">
              <Field label="Set status">
                <select name="status" required className={engInput}>
                  {selected.status === 'submitted' && <option value="reviewing">Reviewing</option>}
                  <option value="accepted">Accepted</option><option value="declined">Declined</option>
                </select>
              </Field>
              <Field label="Internal review note"><textarea name="note" rows={2} className={engInput} maxLength={1000} required /></Field>
              <button className={engBtnPrimary} disabled={busy}>Save review</button>
            </form>
          )}
          <h4 className="font-medium">Review history</h4>
          {busy && !history.length ? <p>Loading history…</p> : history.length ? (
            <ul className="space-y-2">{history.map((entry) => (
              <li key={entry.id} className="break-words text-sm">
                {new Date(entry.createdAt).toLocaleString()} · {entry.meta.previous} → {entry.meta.status} · {entry.meta.note}
              </li>
            ))}</ul>
          ) : !error && <p className="text-sm text-muted">No reviews yet.</p>}
        </section>
      )}
    </Card>
  );
}
