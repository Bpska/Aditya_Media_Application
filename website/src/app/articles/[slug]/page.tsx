import Link from 'next/link';
import { ArrowLeft, Calendar, Eye, MessageSquare } from 'lucide-react';
import { notFound } from 'next/navigation';
import T from '@/components/T';
import { apiGet, mediaUrl } from '@/lib/api';
import { ARTICLE_LANGUAGE, articleCategory, type WebsiteArticle } from '@/lib/article';
import { HTML_LANG, isSiteLang, SITE_LOCALE, tSite } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';

export const dynamic = 'force-dynamic';

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  user?: { name: string | null } | null;
};

export default async function ArticlePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { slug } = await params;
  const article = await apiGet<WebsiteArticle>(`/articles/${encodeURIComponent(slug)}`);
  if (!article) notFound();

  const { lang: queryLang } = await searchParams;
  const lang = await getRequestLanguage(queryLang);
  const dateFormat = new Intl.DateTimeFormat(SITE_LOCALE[lang], { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });
  const numberFormat = new Intl.NumberFormat(SITE_LOCALE[lang]);
  const articleLang = HTML_LANG[article.language];
  const commentsRes = await apiGet<{ items: Comment[]; total: number }>(`/articles/${article.id}/comments?limit=20`);
  const comments = commentsRes?.items ?? [];
  const readMins = Math.max(1, Math.ceil(article.body.trim().split(/\s+/).length / 180));
  const isBlog = article.kind === 'blog';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href={{ pathname: isBlog ? '/blog' : '/', query: isSiteLang(queryLang) ? { lang: queryLang } : {} }} className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-bold text-[#002E9E] transition-colors hover:border-[#00BAF2]">
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        <T k={isBlog ? 'Back to Blog' : 'Back to Newsroom'} />
      </Link>

      <article className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-10">
        <div className="mb-4 flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-full bg-[#EAF4FF] px-3 py-1 font-bold text-[#002E9E]">
            {articleCategory(article.category, lang) ?? tSite(lang, isBlog ? 'Blog' : 'News')}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold uppercase text-slate-600">
            <T k={ARTICLE_LANGUAGE[article.language]} />
          </span>
          {article.author?.name && <span className="font-semibold text-muted">{article.author.name}</span>}
          {article.publishedAt && (
            <time dateTime={article.publishedAt} className="inline-flex items-center gap-1 text-placeholder">
              <Calendar className="h-3.5 w-3.5" />
              {dateFormat.format(new Date(article.publishedAt))}
            </time>
          )}
          <span className="inline-flex items-center gap-1 text-placeholder">
            <Eye className="h-3.5 w-3.5 shrink-0" />
            <T k="{count} views" values={{ count: numberFormat.format(article.viewCount) }} />
          </span>
          <span className="text-placeholder">
            <T k="{minutes} min read" values={{ minutes: numberFormat.format(readMins) }} />
          </span>
        </div>

        <h1 lang={articleLang} className="text-2xl font-extrabold leading-tight text-ink sm:text-4xl">{article.title}</h1>
        {article.summary && (
          <p lang={articleLang} className="mt-4 whitespace-pre-line rounded-r-xl border-l-4 border-[#00BAF2] bg-[#F4F8FF] px-4 py-3 text-base font-medium leading-relaxed text-slate-700">
            {article.summary}
          </p>
        )}
        {mediaUrl(article.coverMedia?.cdnUrl) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(article.coverMedia?.cdnUrl)!} alt={article.title} className="mt-6 max-h-[32rem] w-full rounded-xl bg-subtle object-contain" />
        )}
        {article.audioMedia?.cdnUrl && (
          <audio aria-label={tSite(lang, 'Listen to this article')} className="mt-6 w-full" controls preload="none" src={article.audioMedia.cdnUrl} />
        )}

        <div lang={articleLang} className="mt-7 space-y-4 text-base leading-relaxed text-ink sm:leading-8">
          {article.body.trim().split(/\r?\n(?:[^\S\r\n]*\r?\n)+/).map((paragraph, index) => (
            <p key={index} className="whitespace-pre-wrap">{paragraph}</p>
          ))}
        </div>
      </article>

      <section className="mt-8 rounded-2xl border border-line bg-white p-4 shadow-xs sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <MessageSquare className="h-4 w-4 shrink-0 text-[#00BAF2]" />
          <T k="Reader Notes ({count})" values={{ count: numberFormat.format(commentsRes?.total ?? comments.length) }} />
        </h2>
        {comments.length === 0 ? (
          <p className="mt-2 text-sm text-muted"><T k="No reader notes yet." /></p>
        ) : (
          <ul className="mt-4 space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="rounded-xl border border-line/80 bg-page p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span className="font-bold text-ink">{c.user?.name ?? tSite(lang, 'Reader')}</span>
                  <time dateTime={c.createdAt}>{dateFormat.format(new Date(c.createdAt))}</time>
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

