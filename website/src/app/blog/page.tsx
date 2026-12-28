import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import BlogCard from '@/components/BlogCard';
import { apiGet, getWebsiteConfig } from '@/lib/api';
import WebsiteArtwork from '@/components/WebsiteArtwork';
import type { WebsiteArticle } from '@/lib/article';
import { isSiteLang, SITE_LOCALE, tSite } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';

export const metadata: Metadata = {
  title: 'Blog — Aditya Media',
  description: 'Latest blogs, news and stories on Odia culture, jatra, music and entertainment from Aditya Media.',
  alternates: { canonical: '/blog' },
};

export const dynamic = 'force-dynamic';

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string; lang?: string }> }) {
  const { page, lang: queryLang } = await searchParams;
  const lang = await getRequestLanguage(queryLang);
  const requestedPage = Number(page);
  const p = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [res, config] = await Promise.all([
    apiGet<{ items: WebsiteArticle[]; meta: { totalPages: number } }>(`/articles?kind=blog&sort=latest&page=${p}&limit=12`),
    getWebsiteConfig(),
  ]);
  const items = res?.items ?? [];
  const pages = res?.meta?.totalPages ?? 1;
  const numberFormat = new Intl.NumberFormat(SITE_LOCALE[lang]);
  const localeQuery: Record<string, string> = isSiteLang(queryLang) ? { lang: queryLang } : {};
  const pageCopy = config?.['website.pageCopy'];
  const blogBadge = pageCopy?.blogBadge?.trim() || '';
  const blogTitle = pageCopy?.blogTitle?.trim() || '';
  const blogSubtitle = pageCopy?.blogSubtitle?.trim() || '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="interior-heading flex flex-col gap-6 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-amber">
            {blogBadge || <T k="Aditya Media Editorial" />}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-brown sm:text-3xl">
            {blogTitle || <T k="Blog" />}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {blogSubtitle || <T k="Stories and updates from Aditya Media." />}
          </p>
        </div>
        <WebsiteArtwork config={config} placement="blog" className="md:w-[42%]" />
      </div>

      {!res ? (
        <p className="mt-8 text-sm text-slate-500"><T k="Blog posts are temporarily unavailable." /></p>
      ) : items.length === 0 ? (
        <p className="mt-8 text-sm text-slate-500"><T k="No blog posts published yet." /></p>
      ) : (
        <div className="story-grid virtual-list mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <BlogCard key={a.id} article={a} lang={lang} localeQuery={localeQuery} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label={tSite(lang, 'Blog pages')} className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-sm font-bold text-brown">
          {p > 1 && <Link className="rounded-lg border border-line bg-white px-4 py-2 hover:border-amber" href={{ pathname: '/blog', query: { ...localeQuery, page: Math.min(p - 1, pages) } }}><T k="← Previous" /></Link>}
          <span className="text-slate-500">
            <T k="Page {page} of {total}" values={{ page: numberFormat.format(p), total: numberFormat.format(pages) }} />
          </span>
          {p < pages && <Link className="rounded-lg border border-line bg-white px-4 py-2 hover:border-amber" href={{ pathname: '/blog', query: { ...localeQuery, page: p + 1 } }}><T k="Next →" /></Link>}
        </nav>
      )}
    </div>
  );
}
