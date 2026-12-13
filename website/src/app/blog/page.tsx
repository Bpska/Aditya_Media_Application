import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Eye } from 'lucide-react';
import { apiGet } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Blog — Aditya Foods & Media',
  description: 'Latest blogs, news and stories on Odia culture, jatra, music and entertainment from Aditya Foods & Media.',
  alternates: { canonical: '/blog' },
};

type Item = {
  id: string; slug: string; title: string; summary: string | null;
  publishedAt: string | null; viewCount: number;
  category?: { nameEn: string } | null;
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  const p = Math.max(1, Number(page) || 1);
  const res = await apiGet<{ items: Item[]; total: number }>(`/articles?kind=blog&sort=latest&page=${p}&limit=12`);
  const items = res?.items ?? [];
  const pages = Math.max(1, Math.ceil((res?.total ?? 0) / 12));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-extrabold text-[#002970] sm:text-3xl">Blog</h1>
      <p className="mt-1 text-sm text-slate-600">Stories and updates from Aditya Foods &amp; Media.</p>

      {items.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500">No blog posts published yet.</p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <Link key={a.id} href={`/articles/${a.slug}`} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-[#00BAF2]">
              <span className="rounded-full bg-[#EAF4FF] px-2.5 py-1 text-xs font-bold text-[#002E9E]">{a.category?.nameEn ?? 'Blog'}</span>
              <h2 className="mt-3 text-lg font-bold leading-snug text-ink">{a.title}</h2>
              {a.summary && <p className="mt-2 line-clamp-3 text-sm text-slate-600">{a.summary}</p>}
              <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                {a.publishedAt && (<span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{new Date(a.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>)}
                <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{a.viewCount}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-sm font-bold text-[#002E9E]">
          {p > 1 && <Link href={`/blog?page=${p - 1}`}>← Previous</Link>}
          <span className="text-slate-500">Page {p} of {pages}</span>
          {p < pages && <Link href={`/blog?page=${p + 1}`}>Next →</Link>}
        </div>
      )}
    </div>
  );
}
