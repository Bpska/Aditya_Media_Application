import T from '@/components/T';
﻿import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Eye } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { ARTICLE_LANGUAGE, articleCategory, type WebsiteArticle } from '@/lib/article';
import { HTML_LANG, isSiteLang, SITE_LOCALE, tSite } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';

export const metadata: Metadata = {
  title: 'Blog — Aditya Foods & Media',
  description: 'Latest blogs, news and stories on Odia culture, jatra, music and entertainment from Aditya Foods & Media.',
  alternates: { canonical: '/blog' },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string; lang?: string }> }) {
  const { page, lang: queryLang } = await searchParams;
  const lang = await getRequestLanguage(queryLang);
  const requestedPage = Number(page);
  const p = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const res = await apiGet<{ items: WebsiteArticle[]; meta: { totalPages: number } }>(`/articles?kind=blog&sort=latest&page=${p}&limit=12`);
  const items = res?.items ?? [];
  const pages = res?.meta?.totalPages ?? 1;
  const dateFormat = new Intl.DateTimeFormat(SITE_LOCALE[lang], { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });
  const numberFormat = new Intl.NumberFormat(SITE_LOCALE[lang]);
  const localeQuery = isSiteLang(queryLang) ? { lang: queryLang } : {};

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-extrabold text-[#002970] sm:text-3xl"><T k="Blog" /></h1>
      <p className="mt-1 text-sm text-slate-600"><T k="Stories and updates from Aditya Foods & Media." /></p>

      {!res ? (
        <p className="mt-8 text-sm text-slate-500"><T k="Blog posts are temporarily unavailable." /></p>
      ) : items.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500"><T k="No blog posts published yet." /></p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <Link key={a.id} href={{ pathname: `/articles/${encodeURIComponent(a.slug)}`, query: localeQuery }} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:border-[#00BAF2]">
              {a.coverMedia?.cdnUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.coverMedia.cdnUrl} alt="" loading="lazy" className="aspect-video w-full bg-subtle object-cover" />
              )}
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-[#EAF4FF] px-2.5 py-1 text-[#002E9E]">{articleCategory(a.category, lang) ?? tSite(lang, 'Blog')}</span>
                  <span className="text-slate-500">{tSite(lang, ARTICLE_LANGUAGE[a.language])}</span>
                </div>
                <h2 lang={HTML_LANG[a.language]} className="mt-3 text-lg font-bold leading-snug text-ink">{a.title}</h2>
                {a.summary && <p lang={HTML_LANG[a.language]} className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{a.summary}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-slate-500">
                  {a.author?.name && <span>{a.author.name}</span>}
                  {a.publishedAt && (
                    <time dateTime={a.publishedAt} className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {dateFormat.format(new Date(a.publishedAt))}
                    </time>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    <T k="{count} views" values={{ count: numberFormat.format(a.viewCount) }} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label={tSite(lang, 'Blog pages')} className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-sm font-bold text-[#002E9E]">
          {p > 1 && <Link className="py-2" href={{ pathname: '/blog', query: { ...localeQuery, page: Math.min(p - 1, pages) } }}><T k="← Previous" /></Link>}
          <span className="text-slate-500">
            <T k="Page {page} of {total}" values={{ page: numberFormat.format(p), total: numberFormat.format(pages) }} />
          </span>
          {p < pages && <Link className="py-2" href={{ pathname: '/blog', query: { ...localeQuery, page: p + 1 } }}><T k="Next →" /></Link>}
        </nav>
      )}
    </div>
  );
}
