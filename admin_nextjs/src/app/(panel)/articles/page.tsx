'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Pencil, Trash2, Plus, Search, FolderTree, Megaphone } from 'lucide-react';
import { imagePreviewUrl } from '@/components/ImageLibrary';
import { PageHeader } from '@/components/ui';
import { useList } from '@/lib/useList';
import { useUrlSearch } from '@/lib/useUrlSearch';
import { api } from '@/lib/client';
import {
  card, thSticky, thRight, td, tdRight, inputBase, btnPrimary, StatusBadge, IconBtn,
  EmptyState, ErrorState, SkeletonRows, AdminPager, ConfirmDialog,
} from '@/components/admin-ui';

type Row = {
  id: string; title: string; kind: 'blog' | 'post'; coverMedia: { cdnUrl: string | null } | null; language: string; status: string; isBreaking: boolean;
  viewCount: number; likeCount?: number; shareCount?: number; saveCount?: number;
  createdAt: string; publishedAt: string | null; scheduledAt: string | null;
  category: { nameEn: string } | null;
};
const LANG: Record<string, string> = { od: 'Odia', en: 'English', hi: 'Hindi' };
const STATUSES = ['draft', 'scheduled', 'published', 'archived'];

export default function Articles() {
  const searchParams = useSearchParams();
  const urlKind = searchParams.get('kind') ?? '';
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState(urlKind === 'blog' || urlKind === 'post' ? urlKind : '');
  const [status, setStatus] = useState('');
  useUrlSearch(setSearch, setPage);
  useEffect(() => {
    if (urlKind === 'blog' || urlKind === 'post') {
      setKind(urlKind);
      setPage(1);
    }
  }, [urlKind]);
  const { data, error, loading, reload } = useList<Row>('admin/articles', { page, search, status, kind });
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  async function setArticleStatus(id: string, s: string) {
    try {
      await api(`admin/articles/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: s }) });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(true);
    try {
      await api(`articles/${toDelete.id}`, { method: 'DELETE' });
      setToDelete(null);
      reload();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const rowCount = data?.items.length ?? 0;

  return (
    <>
      <PageHeader
        title={kind === 'blog' ? 'Website Blogs' : kind === 'post' ? 'App Blogs & Posts' : 'Community & Blogs'}
        sub={
          kind === 'blog'
            ? 'Manage blog articles published on the Aditya Media Website (Home & Blog pages).'
            : kind === 'post'
            ? 'Manage community posts and blog stories published inside the Android mobile app.'
            : 'Manage Website Blogs and Android App Community posts.'
        }
        action={
          <div className="flex items-center gap-3">
            <Link href="/articles/categories" className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <FolderTree size={16} aria-hidden /> Categories
            </Link>
            <Link href={kind ? `/articles/new?kind=${kind}` : '/articles/new'} className={btnPrimary}>
              <Plus size={16} aria-hidden /> {kind === 'blog' ? 'New Website Blog' : kind === 'post' ? 'New App Post' : 'New post or blog'}
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Content format" className="flex gap-2">
          {[['', 'All'], ['blog', 'Website Blogs'], ['post', 'App Posts']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={kind === value}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${kind === value ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-line bg-surface text-muted hover:text-ink'}`}
              onClick={() => { setKind(value); setPage(1); }}>{label}</button>
          ))}
        </div>
        <div className="relative w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            className={`${inputBase} pl-9`}
            placeholder="Search title"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            aria-label="Search articles"
          />
        </div>
        <select className={`${inputBase} w-44`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      <section className={`${card} overflow-x-auto`}>
        {error ? (
          <ErrorState message={error} />
        ) : (
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr>
                <th className={thSticky}>Title</th>
                <th className={thSticky}>Category</th>
                <th className={thSticky}>Language</th>
                <th className={thSticky}>Status</th>
                <th className={thRight}>Views</th>
                <th className={thRight}>Likes</th>
                <th className={thRight}>Shares</th>
                <th className={thRight}>Saves</th>
                <th className={thSticky}>Date</th>
                <th className={`${thSticky} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <SkeletonRows rows={6} cols={10} />
              ) : rowCount === 0 ? (
                <tr><td colSpan={10} className="p-0"><EmptyState title="No articles match" hint="Try a different search or status filter, or create a new article." /></td></tr>
              ) : (
                data!.items.map((a) => {
                  const date = a.publishedAt ?? a.scheduledAt ?? a.createdAt;
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className={`${td} max-w-[340px]`}>
                        <div className="flex items-center gap-3">
                          {a.coverMedia?.cdnUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={imagePreviewUrl(a.coverMedia.cdnUrl)} alt="" className="h-11 w-16 shrink-0 rounded-md bg-subtle object-cover" />
                          )}
                          <div className="min-w-0">
                        <span className="line-clamp-1">
                          {a.isBreaking && (
                            <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                              <Megaphone size={12} aria-hidden /> Breaking
                            </span>
                          )}
                          <Link href={`/articles/${a.id}`} className="font-medium text-slate-900 hover:text-amber-700 hover:underline">
                            {a.title}
                          </Link>
                        </span>
                            <span className="text-xs text-muted">{a.kind === 'post' ? 'Post' : 'Blog'}</span>
                          </div>
                        </div>
                      </td>
                      <td className={td}>{a.category?.nameEn ?? '—'}</td>
                      <td className={td}>{LANG[a.language] ?? a.language}</td>
                      <td className={td}><StatusBadge value={a.status} /></td>
                      <td className={tdRight}>{a.viewCount.toLocaleString()}</td>
                      <td className={tdRight}>{(a.likeCount ?? 0).toLocaleString()}</td>
                      <td className={tdRight}>{(a.shareCount ?? 0).toLocaleString()}</td>
                      <td className={tdRight}>{(a.saveCount ?? 0).toLocaleString()}</td>
                      <td className={td}>{date ? new Date(date).toLocaleDateString() : '—'}</td>
                      <td className={td}>
                        <div className="flex items-center justify-end gap-1">
                          {a.status !== 'published' && (
                            <IconBtn label="Publish" onClick={() => setArticleStatus(a.id, 'published')}>
                              <Megaphone size={16} aria-hidden />
                            </IconBtn>
                          )}
                          <Link
                            href={`/articles/${a.id}`}
                            title="Edit"
                            aria-label={`Edit ${a.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-slate-500 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil size={16} aria-hidden />
                          </Link>
                          <IconBtn label="Delete" tone="danger" onClick={() => setToDelete(a)}>
                            <Trash2 size={16} aria-hidden />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
        {data && <AdminPager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </section>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete article"
        body={<>Delete <b className="text-slate-900">{toDelete?.title}</b>? This archives it and removes it from the feed; it can be recovered from the database if needed.</>}
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
