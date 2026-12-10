import Link from 'next/link';
import { Calendar, Clapperboard, Flame, MapPin, Newspaper, Shield, Sparkles, Sun, ArrowRight } from 'lucide-react';
import { apiGet } from '@/lib/api';

type Article = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  language: string;
  isBreaking: boolean;
  publishedAt: string | null;
  viewCount: number;
  category?: { id: string; nameEn: string; nameOd: string; nameHi: string } | null;
};

type Category = { id: string; slug: string; nameOd: string; nameEn: string; nameHi: string };
type Panchang = { tithi?: string; nakshatra?: string; sunrise?: string; sunset?: string; festival?: string };
type Poll = { id: string; question: string; options: { id: string; label: string; _count?: { votes: number } }[] };
type EventItem = { id: string; title: string; district: string | null; venue: string | null; startsAt: string };
type ShortItem = { id: string; caption: string | null; viewCount: number; likeCount: number; troupe?: { name: string } | null };

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' || sp.lang === 'hi' ? sp.lang : 'od';
  const cat = sp.category ?? '';

  const [articlesRes, categories, panchang, polls, events, shortsRes] = await Promise.all([
    apiGet<{ items: Article[] }>(`/articles?lang=${lang}&limit=12${cat ? `&categoryId=${encodeURIComponent(cat)}` : ''}`),
    apiGet<Category[]>('/categories'),
    apiGet<Panchang>('/astrology/panchang/today'),
    apiGet<Poll[]>('/engagement/polls/active'),
    apiGet<EventItem[]>('/engagement/events/upcoming'),
    apiGet<{ items: ShortItem[] }>('/shorts/feed?limit=4'),
  ]);

  const articles = articlesRes?.items ?? [];
  const lead = articles[0] ?? null;
  const rest = articles.slice(1);
  const breaking = articles.filter((a) => a.isBreaking);
  const cats = categories ?? [];
  const activePoll = polls?.[0] ?? null;
  const upcomingEvents = (events ?? []).slice(0, 4);
  const shorts = shortsRes?.items ?? [];

  return (
    <div>
      {breaking.length > 0 && (
        <div className="bg-brown text-white">
          <div className="mx-auto flex max-w-6xl items-center gap-3 overflow-x-auto px-4 py-2 text-xs sm:px-6">
            <span className="shrink-0 rounded bg-amber px-2 py-0.5 font-bold uppercase text-brown">Breaking</span>
            <Link href={`/articles/${breaking[0].slug}`} className="truncate font-medium hover:underline">
              {breaking[0].title}
            </Link>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Language & Category Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/?lang=${lang}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                !cat ? 'bg-brown text-white' : 'border border-line bg-white text-muted hover:text-brown'
              }`}
            >
              All News
            </Link>
            {cats.map((c) => (
              <Link
                key={c.id}
                href={`/?lang=${lang}&category=${c.id}`}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  cat === c.id ? 'bg-brown text-white' : 'border border-line bg-white text-muted hover:text-brown'
                }`}
              >
                {lang === 'od' ? c.nameOd : lang === 'hi' ? c.nameHi : c.nameEn}
              </Link>
            ))}
          </div>

          <div className="inline-flex rounded-md border border-line bg-white p-0.5 text-xs">
            {[
              { code: 'od', label: 'ଓଡ଼ିଆ' },
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिन्दी' },
            ].map((l) => (
              <Link
                key={l.code}
                href={`/?lang=${l.code}${cat ? `&category=${cat}` : ''}`}
                className={`rounded px-3 py-1.5 font-medium transition-colors ${
                  lang === l.code ? 'bg-amber text-brown font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Hero Grid: Lead Story + Today's Panchang */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-6 shadow-sm lg:col-span-2">
            {lead ? (
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="mb-3 flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-text">
                      {lead.category ? (lang === 'od' ? lead.category.nameOd : lead.category.nameEn) : 'Top Story'}
                    </span>
                    {lead.publishedAt && (
                      <span className="text-placeholder">{new Date(lead.publishedAt).toLocaleDateString('en-IN')}</span>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold leading-snug text-ink sm:text-3xl">
                    <Link href={`/articles/${lead.slug}`} className="hover:text-brown">
                      {lead.title}
                    </Link>
                  </h1>
                  {lead.summary && (
                    <p className="mt-3 line-clamp-3 text-base leading-relaxed text-muted">{lead.summary}</p>
                  )}
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                  <span className="text-xs text-placeholder">{lead.viewCount.toLocaleString('en-IN')} views</span>
                  <Link
                    href={`/articles/${lead.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brown hover:text-amber-hover"
                  >
                    Read full story <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <Newspaper className="mx-auto h-8 w-8 text-amber" />
                <h1 className="mt-3 text-xl font-bold text-ink">Welcome to Aditya Media</h1>
                <p className="mt-1 text-sm text-muted">
                  Regional news, Jatra shorts, village directory, and daily Rasi Phal in Odia, English, and Hindi.
                </p>
              </div>
            )}
          </div>

          <aside className="rounded-xl border border-brown/15 bg-brown p-6 text-white shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber">
                <Sun className="h-4 w-4" /> Today&apos;s Panchang
              </span>
              <Link href="/astrology" className="text-xs font-medium text-amber-200 hover:text-white">
                12 Rasis →
              </Link>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-white/10 p-3">
                <dt className="text-[11px] text-amber-100/70">Tithi</dt>
                <dd className="mt-0.5 font-semibold">{panchang?.tithi ?? '—'}</dd>
              </div>
              <div className="rounded-lg bg-white/10 p-3">
                <dt className="text-[11px] text-amber-100/70">Nakshatra</dt>
                <dd className="mt-0.5 font-semibold">{panchang?.nakshatra ?? '—'}</dd>
              </div>
              <div className="rounded-lg bg-white/10 p-3">
                <dt className="text-[11px] text-amber-100/70">Sunrise</dt>
                <dd className="mt-0.5 font-semibold">{panchang?.sunrise ?? '—'}</dd>
              </div>
              <div className="rounded-lg bg-white/10 p-3">
                <dt className="text-[11px] text-amber-100/70">Sunset</dt>
                <dd className="mt-0.5 font-semibold">{panchang?.sunset ?? '—'}</dd>
              </div>
            </dl>
            {panchang?.festival && (
              <p className="mt-3 rounded-lg bg-amber/20 px-3 py-2 text-xs font-medium text-amber-100">
                Festival: {panchang.festival}
              </p>
            )}
          </aside>
        </section>

        {/* News Grid */}
        {rest.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-ink">Latest Stories</h2>
              <span className="text-xs text-muted">{articles.length} stories loaded</span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((a) => (
                <article
                  key={a.id}
                  className="flex flex-col justify-between rounded-xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-amber/60"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-text">
                        {a.category ? (lang === 'od' ? a.category.nameOd : a.category.nameEn) : 'News'}
                      </span>
                      <span className="text-placeholder">{a.viewCount} views</span>
                    </div>
                    <h3 className="text-base font-semibold leading-snug text-ink">
                      <Link href={`/articles/${a.slug}`} className="hover:text-brown">
                        {a.title}
                      </Link>
                    </h3>
                    {a.summary && <p className="mt-2 line-clamp-2 text-sm text-muted">{a.summary}</p>}
                  </div>
                  <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between text-xs text-placeholder">
                    <span>{a.publishedAt ? new Date(a.publishedAt).toLocaleDateString('en-IN') : 'Recent'}</span>
                    <Link href={`/articles/${a.slug}`} className="font-semibold text-brown hover:underline">
                      Read →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Jatra Shorts & Community Widgets */}
        <section className="mt-12 grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Clapperboard className="h-4 w-4 text-amber" /> Jatra Shorts
              </h2>
              <Link href="/shorts" className="text-xs font-semibold text-brown hover:underline">Watch all →</Link>
            </div>
            {shorts.length === 0 ? (
              <p className="text-sm text-muted">Short reels from Odisha Jatra troupes appear here once published.</p>
            ) : (
              <ul className="space-y-3">
                {shorts.map((s) => (
                  <li key={s.id} className="rounded-lg border border-line/70 bg-page p-3">
                    <p className="line-clamp-1 text-sm font-medium text-ink">{s.caption ?? 'Jatra Short'}</p>
                    <p className="mt-1 text-xs text-muted">
                      {s.troupe?.name ?? 'Aditya Media'} · {s.viewCount} views · {s.likeCount} likes
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Calendar className="h-4 w-4 text-amber" /> Upcoming Events
              </h2>
              <Link href="/events" className="text-xs font-semibold text-brown hover:underline">Calendar →</Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-muted">No upcoming Jatra events scheduled right now.</p>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((ev) => (
                  <li key={ev.id} className="rounded-lg border border-line/70 bg-page p-3">
                    <p className="text-sm font-medium text-ink">{ev.title}</p>
                    <p className="mt-1 text-xs text-muted">
                      {[ev.venue, ev.district].filter(Boolean).join(', ') || 'Odisha'} ·{' '}
                      {new Date(ev.startsAt).toLocaleDateString('en-IN')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Flame className="h-4 w-4 text-amber" /> Community Poll
              </h2>
              <span className="text-xs text-placeholder">Vote in App</span>
            </div>
            {activePoll ? (
              <div>
                <p className="text-sm font-semibold text-ink">{activePoll.question}</p>
                <ul className="mt-3 space-y-2">
                  {activePoll.options.map((o) => (
                    <li key={o.id} className="flex items-center justify-between rounded-md border border-line bg-page px-3 py-2 text-xs">
                      <span className="font-medium text-ink">{o.label}</span>
                      <span className="tabular-nums text-muted">{o._count?.votes ?? 0} votes</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-muted">Daily polls and quizzes are active inside the Aditya Media Android app.</p>
            )}
          </div>
        </section>

        {/* Feature Directory Strip */}
        <section className="mt-12 grid gap-4 sm:grid-cols-3">
          <Link href="/villages" className="rounded-xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-amber">
            <MapPin className="h-5 w-5 text-amber" />
            <h3 className="mt-3 text-base font-semibold text-ink">Odisha Village Directory</h3>
            <p className="mt-1 text-sm text-muted">Search villages, PIN codes, blocks, and police stations across Odisha.</p>
          </Link>
          <Link href="/astrology" className="rounded-xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-amber">
            <Sparkles className="h-5 w-5 text-amber" />
            <h3 className="mt-3 text-base font-semibold text-ink">Daily Rasi Phal &amp; Panchang</h3>
            <p className="mt-1 text-sm text-muted">Check all 12 Rasi predictions and auspicious timings in Odia, English &amp; Hindi.</p>
          </Link>
          <Link href="/about" className="rounded-xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-amber">
            <Shield className="h-5 w-5 text-amber" />
            <h3 className="mt-3 text-base font-semibold text-ink">Jatra Kalyan Bima &amp; App</h3>
            <p className="mt-1 text-sm text-muted">Artist welfare coverage, greeting card generator, and daily rewards in the Android app.</p>
          </Link>
        </section>
      </div>
    </div>
  );
}
