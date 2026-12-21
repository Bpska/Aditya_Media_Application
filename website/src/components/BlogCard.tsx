import Link from 'next/link';
import { Calendar, Eye } from 'lucide-react';
import T from '@/components/T';
import { mediaUrl } from '@/lib/api';
import { ARTICLE_LANGUAGE, articleCategory, type WebsiteArticle } from '@/lib/article';
import { HTML_LANG, SITE_LOCALE, tSite, type SiteLang } from '@/lib/i18n';

export default function BlogCard({
  article,
  lang,
  localeQuery = {},
}: {
  article: WebsiteArticle;
  lang: SiteLang;
  localeQuery?: Record<string, string>;
}) {
  const dateFormat = new Intl.DateTimeFormat(SITE_LOCALE[lang], {
    dateStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  });
  const numberFormat = new Intl.NumberFormat(SITE_LOCALE[lang]);
  const coverSrc = mediaUrl(article.coverMedia?.cdnUrl);
  const langLabel = ARTICLE_LANGUAGE[article.language] ?? 'Odia';

  return (
    <Link
      href={{
        pathname: `/articles/${encodeURIComponent(article.slug)}`,
        query: localeQuery,
      }}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#DCEEFF] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#00BAF2] hover:shadow-md"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#EEF6FF]">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={article.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#002970] to-[#00BAF2] p-4 text-center">
            <span className="line-clamp-2 text-xs font-bold text-white/90">
              {article.title}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-[#EAF4FF] px-2.5 py-1 text-[#002E9E]">
            {articleCategory(article.category, lang) ?? tSite(lang, 'Blog')}
          </span>
          <span className="text-slate-500">{tSite(lang, langLabel)}</span>
        </div>

        <h3
          lang={HTML_LANG[article.language]}
          className="mt-3 line-clamp-2 text-base font-bold leading-snug text-[#002970] transition-colors group-hover:text-[#00BAF2] sm:text-lg"
        >
          {article.title}
        </h3>

        {article.summary && (
          <p
            lang={HTML_LANG[article.language]}
            className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600"
          >
            {article.summary}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-slate-500">
          {article.author?.name && <span>{article.author.name}</span>}
          {article.publishedAt && (
            <time
              dateTime={article.publishedAt}
              className="inline-flex items-center gap-1"
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              {dateFormat.format(new Date(article.publishedAt))}
            </time>
          )}
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5 shrink-0" />
            <T
              k="{count} views"
              values={{ count: numberFormat.format(article.viewCount) }}
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
