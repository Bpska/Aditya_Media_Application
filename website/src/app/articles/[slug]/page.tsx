import Link from 'next/link';
import { ArrowLeft, Calendar, Eye, MessageSquare } from 'lucide-react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { apiGet } from '@/lib/api';

type ArticleDetail = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body: string;
  language: string;
  publishedAt: string | null;
  viewCount: number;
  category?: { nameEn: string; nameOd: string } | null;
};

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  user?: { name: string | null } | null;
};

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await apiGet<ArticleDetail>(`/articles/${encodeURIComponent(slug)}`);
  if (!article) notFound();

  const commentsRes = await apiGet<{ items: Comment[]; total: number }>(`/articles/${article.id}/comments?limit=20`);
  const comments = commentsRes?.items ?? [];
  const readMins = Math.max(1, Math.ceil(article.body.split(/\s+/).length / 180));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/" className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-bold text-[#002E9E] transition-colors hover:border-[#00BAF2]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Newsroom
      </Link>

      <article className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-4 flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-full bg-[#EAF4FF] px-3 py-1 font-bold text-[#002E9E]">
            {article.category?.nameEn ?? 'News'}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold uppercase text-slate-600">
            {article.language}
          </span>
          {article.publishedAt && (
            <span className="inline-flex items-center gap-1 text-placeholder">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(article.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-placeholder">
            <Eye className="h-3.5 w-3.5" /> {article.viewCount.toLocaleString('en-IN')} views · {readMins} min read
          </span>
        </div>

        <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-4xl">{article.title}</h1>
        {article.summary && (
          <p className="mt-4 rounded-r-xl border-l-4 border-[#00BAF2] bg-[#F4F8FF] px-4 py-3 text-base font-medium leading-relaxed text-slate-700">
            {article.summary}
          </p>
        )}

        <div className="mt-7 space-y-4 whitespace-pre-line text-base leading-8 text-ink">
          {article.body}
        </div>
      </article>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <MessageSquare className="h-4 w-4 text-[#00BAF2]" /> Reader Notes ({commentsRes?.total ?? comments.length})
        </h2>
        {comments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No reader notes yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="rounded-xl border border-line/80 bg-page p-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="font-bold text-ink">{c.user?.name ?? 'Reader'}</span>
                  <span>{new Date(c.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
                <p className="mt-1.5 text-sm text-ink">{c.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

