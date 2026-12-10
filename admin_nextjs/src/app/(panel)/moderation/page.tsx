'use client';
import { useState } from 'react';
import { EyeOff, Eye, MessageSquareWarning } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import {
  card, thSticky, td, inputBase, StatusBadge, IconBtn, EmptyState, ErrorState, SkeletonRows,
  AdminPager, ConfirmDialog,
} from '@/components/admin-ui';

type Row = {
  id: string; body: string; isHidden: boolean; createdAt: string;
  user: { phone: string; name: string | null };
  article: { title: string } | null;
};

export default function Moderation() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { data, error, loading, reload } = useList<Row>('admin/comments', { page, status });
  const [pending, setPending] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmToggle() {
    if (!pending) return;
    setBusy(true);
    try {
      await api(`admin/comments/${pending.id}`, { method: 'PATCH', body: JSON.stringify({ isHidden: !pending.isHidden }) });
      setPending(null);
      reload();
    } catch (e) { alert((e as Error).message); }
    finally { setBusy(false); }
  }

  const rowCount = data?.items.length ?? 0;

  return (
    <>
      <PageHeader
        title="Moderation"
        sub="Review reported and flagged comments. Every action is recorded in the audit log."
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <select className={`${inputBase} w-52`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter comments">
          <option value="">All comments</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      <section className={`${card} overflow-x-auto`}>
        {error ? (
          <ErrorState message={error} />
        ) : (
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr>
                <th className={thSticky}>Comment</th>
                <th className={thSticky}>Reporter / author</th>
                <th className={thSticky}>On article</th>
                <th className={thSticky}>State</th>
                <th className={`${thSticky} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <SkeletonRows rows={6} cols={5} />
              ) : rowCount === 0 ? (
                <tr><td colSpan={5} className="p-0"><EmptyState title="Nothing to review" hint="Flagged and hidden comments will show up here." /></td></tr>
              ) : (
                data!.items.map((c) => (
                  <tr key={c.id} className="align-top hover:bg-slate-50">
                    <td className={`${td} max-w-[380px]`}>
                      <p className="line-clamp-3 text-slate-700">{c.body}</p>
                      <p className="mt-1 text-xs text-slate-400">{new Date(c.createdAt).toLocaleString()}</p>
                    </td>
                    <td className={td}>{c.user.name ?? c.user.phone}</td>
                    <td className={`${td} max-w-[220px] truncate`}>{c.article?.title ?? '—'}</td>
                    <td className={td}><StatusBadge value={c.isHidden ? 'hidden' : 'visible'} /></td>
                    <td className={td}>
                      <div className="flex items-center justify-end gap-1">
                        <IconBtn
                          label={c.isHidden ? 'Restore comment' : 'Hide comment'}
                          tone={c.isHidden ? 'default' : 'danger'}
                          onClick={() => setPending(c)}
                        >
                          {c.isHidden ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />}
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {data && <AdminPager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </section>

      <ConfirmDialog
        open={!!pending}
        title={pending?.isHidden ? 'Restore comment' : 'Hide comment'}
        body={
          <div className="space-y-3">
            <p className="flex items-start gap-2 rounded-md bg-slate-50 p-3 text-slate-700">
              <MessageSquareWarning size={16} className="mt-0.5 shrink-0 text-amber-500" aria-hidden />
              <span>{pending?.body}</span>
            </p>
            <p>
              {pending?.isHidden
                ? 'This will make the comment visible again to all readers.'
                : 'This will hide the comment from readers immediately. You can restore it later.'}
            </p>
          </div>
        }
        confirmLabel={pending?.isHidden ? 'Restore' : 'Hide'}
        tone={pending?.isHidden ? 'default' : 'danger'}
        busy={busy}
        onConfirm={confirmToggle}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
