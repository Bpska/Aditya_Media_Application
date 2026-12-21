'use client';
import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader, Card, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Notice, stickyTh, TableSkeleton, EmptyState, IconAction } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

type TrashedArticle = {
  id: string;
  title: string;
  kind: string;
  language: string;
  deletedAt: string;
  createdAt: string;
  daysLeft: number;
};

export default function RecycleBinPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<TrashedArticle>('admin/recycle-bin', { page });
  const [notice, setNotice] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function restore(item: TrashedArticle) {
    setBusyId(item.id);
    setNotice(null);
    try {
      await api(`admin/recycle-bin/${item.id}/restore`, { method: 'POST' });
      setNotice({ k: 'ok', t: `Restored "${item.title}" to drafts.` });
      reload();
    } catch (e) {
      setNotice({ k: 'error', t: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  async function purge(item: TrashedArticle) {
    if (!confirm(`Permanently delete "${item.title}"? This cannot be undone.`)) return;
    setBusyId(item.id);
    setNotice(null);
    try {
      await api(`admin/recycle-bin/${item.id}`, { method: 'DELETE' });
      setNotice({ k: 'ok', t: `Permanently deleted "${item.title}".` });
      reload();
    } catch (e) {
      setNotice({ k: 'error', t: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Recycle Bin"
        sub="Posts and blogs older than 30 days move here automatically. Items with no activity for 7 days are permanently deleted."
      />
      {notice && <div className="mb-4"><Notice kind={notice.k}>{notice.t}</Notice></div>}
      <Card className="max-h-[70vh] overflow-auto">
        {error ? (
          <p role="alert" className="p-5 text-sm text-danger">{error}</p>
        ) : (
          <table className="w-full min-w-[680px]">
            <thead>
              <tr>
                <th className={stickyTh}>Title</th>
                <th className={stickyTh}>Type</th>
                <th className={stickyTh}>Moved to Bin</th>
                <th className={stickyTh}>Auto-Delete In</th>
                <th className={`${stickyTh} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <TableSkeleton rows={5} cols={5} />
              ) : !data?.items.length ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState icon={<Trash2 size={28} />} title="Recycle Bin is empty." />
                  </td>
                </tr>
              ) : (
                data.items.map((item) => (
                  <tr key={item.id} className="border-t border-line">
                    <td className={`${td} font-medium text-ink`}>{item.title}</td>
                    <td className={`${td} uppercase text-xs text-muted`}>{item.kind}</td>
                    <td className={`${td} whitespace-nowrap text-xs text-muted`}>
                      {new Date(item.deletedAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className={td}>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {item.daysLeft} {item.daysLeft === 1 ? 'day' : 'days'} left
                      </span>
                    </td>
                    <td className={`${td} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <IconAction
                          label="Restore to drafts"
                          disabled={busyId === item.id}
                          onClick={() => restore(item)}
                        >
                          <RotateCcw size={14} />
                        </IconAction>
                        <IconAction
                          label="Delete permanently"
                          tone="danger"
                          disabled={busyId === item.id}
                          onClick={() => purge(item)}
                        >
                          <Trash2 size={14} />
                        </IconAction>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>
    </>
  );
}
