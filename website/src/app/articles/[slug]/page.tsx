import Link from 'next/link';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { notFound } from 'next/navigation';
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-brown hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to News
      </Link>

      <article className="rounded-xl border border-line bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-text">
            {article.category?.nameEn ?? 'News'}
          </span>
          <span className="uppercase text-muted">{article.language}</span>
          {article.publishedAt && (
            <span className="text-placeholder">· {new Date(article.publishedAt).toLocaleDateString('en-IN')}</span>
          )}
          <span className="text-placeholder">· {article.viewCount.toLocaleString('en-IN')} views</span>
        </div>

        <h1 className="text-2xl font-bold leading-snug text-ink sm:text-3xl">{article.title}</h1>
        {article.summary && (
          <p className="mt-3 border-l-2 border-amber pl-4 text-base text-muted">{article.summary}</p>
        )}

        <div className="mt-6 space-y-4 text-base leading-relaxed text-ink whitespace-pre-line">
          {article.body}
        </div>
      </article>

      <section className="mt-8 rounded-xl border border-line bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <MessageSquare className="h-4 w-4 text-amber" /> Reader Comments ({commentsRes?.total ?? comments.length})
        </h2>
        {comments.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No comments yet. Join the conversation in the Aditya Media Android app.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="rounded-lg border border-line/70 bg-page p-4">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="font-semibold text-ink">{c.user?.name ?? 'Reader'}</span>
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
