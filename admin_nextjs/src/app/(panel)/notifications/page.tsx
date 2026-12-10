'use client';
import { useState } from 'react';
import { PageHeader, Card, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Field, Notice, CharCount, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import { BellRing, Send } from 'lucide-react';

type N = { id: string; title: string; body: string | null; createdAt: string };
const TITLE_MAX = 100;
const BODY_MAX = 400;

export default function Notifications() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<N>('admin/notifications', { page });
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!confirm('Send this to ALL app users now? This cannot be undone.')) return;
    setBusy(true); setMsg(null);
    try {
      await api('admin/notifications', { method: 'POST', body: JSON.stringify({ title, body }) });
      setTitle(''); setBody(''); setMsg({ k: 'ok', t: 'Sent to all users.' }); reload();
    } catch (e2) { setMsg({ k: 'error', t: (e2 as Error).message }); }
    finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Notifications" sub="Broadcast to every user. Targeting by language or segment comes with the push (FCM) integration." />
      <div className="grid grid-cols-3 gap-6 max-[1100px]:grid-cols-1">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">New broadcast</h2>
          <form onSubmit={send} className="space-y-4">
            <Field label="Title">
              <input className={engInput} value={title} onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))} maxLength={TITLE_MAX} required />
              <div className="mt-1 flex justify-end"><CharCount value={title.length} max={TITLE_MAX} /></div>
            </Field>
            <Field label="Message">
              <textarea className={engInput} rows={4} value={body} onChange={(e) => setBody(e.target.value.slice(0, BODY_MAX))} maxLength={BODY_MAX} required />
              <div className="mt-1 flex justify-end"><CharCount value={body.length} max={BODY_MAX} /></div>
            </Field>
            <div className="rounded-md border border-line bg-page p-3 text-xs">
              <p className="font-semibold text-ink">{title || 'Title preview'}</p>
              <p className="mt-1 text-muted">{body || 'Message preview'}</p>
            </div>
            <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface px-5 py-4">
              <button className={`${engBtnPrimary} w-full`} disabled={busy}>
                {busy ? 'Sending…' : (<><Send size={16} /> Send to all users</>)}
              </button>
            </div>
            {msg && <Notice kind={msg.k}>{msg.t}</Notice>}
          </form>
        </Card>
        <Card className="col-span-2 max-h-[70vh] overflow-auto max-[1100px]:col-span-1">
          <h2 className="sticky top-0 z-10 bg-surface px-5 pt-5 pb-2 text-sm font-semibold text-ink">History</h2>
          <table className="w-full min-w-[480px]">
            <thead><tr><th className={stickyTh}>Sent</th><th className={stickyTh}>Message</th></tr></thead>
            <tbody>
              {error ? (
                <tr><td colSpan={2} className="p-5 text-sm text-danger" role="alert">{error}</td></tr>
              ) : loading && !data ? (
                <TableSkeleton rows={4} cols={2} />
              ) : !data?.items.length ? (
                <tr><td colSpan={2}><EmptyState icon={<BellRing size={28} />} title="Nothing sent yet." hint="Your first broadcast will show up here." /></td></tr>
              ) : (
                data.items.map((n) => (
                  <tr key={n.id} className="border-t border-line align-top">
                    <td className={`${td} whitespace-nowrap`}>{new Date(n.createdAt).toLocaleString('en-IN')}</td>
                    <td className={td}><div className="font-medium text-ink">{n.title}</div><div className="text-muted">{n.body}</div></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
        </Card>
      </div>
    </>
  );
}
