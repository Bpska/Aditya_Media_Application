import T from '@/components/T';
import Link from 'next/link';
import { isSiteLang, SITE_LOCALE, tSite } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';
import AndroidPhoneMockup from '@/components/AndroidPhoneMockup';
import ShortPoster from '@/components/ShortPoster';
import BlogCard from '@/components/BlogCard';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Eye,
  Heart,
  MapPin,
} from 'lucide-react';
import { apiGet, mediaUrl } from '@/lib/api';
import type { WebsiteArticle } from '@/lib/article';
import { PlayStoreBadge } from '@/components/Footer';
import HeroSlider, { type HeroSlideInput } from '@/components/HeroSlider';

type EventItem = { id: string; title: string; district: string | null; venue: string | null; startsAt: string };
type ShortItem = {
  id: string;
  caption: string | null;
  viewCount: number;
  likeCount: number;
  videoMedia?: { posterUrl?: string | null } | null;
  troupe?: { name: string; isVerified?: boolean } | null;
};

type HomeSettings = {
  'website.heroDesktopImages'?: unknown;
  'website.heroMobileImages'?: unknown;
};

function extractImageList(raw: unknown): HeroSlideInput[] {
  if (!Array.isArray(raw)) return [];
  const out: HeroSlideInput[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ src: mediaUrl(item) ?? item.trim() });
    } else if (item && typeof item === 'object' && typeof (item as { image?: unknown }).image === 'string') {
      const image = (item as { image: string }).image.trim();
      const link = typeof (item as { link?: unknown }).link === 'string' ? (item as { link: string }).link.trim() : undefined;
      if (image) out.push({ src: mediaUrl(image) ?? image, link: link || undefined });
    }
  }
  return out;
}

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang: queryLang } = await searchParams;
  const uiLang = await getRequestLanguage(queryLang);
  const locale = SITE_LOCALE[uiLang];
  const localeQuery: Record<string, string> = isSiteLang(queryLang) ? { lang: queryLang } : {};

  const [blogsRes, events, shortsRes, homeSettings] = await Promise.all([
    apiGet<{ items: WebsiteArticle[] }>('/articles?sort=latest&limit=6'),
    apiGet<EventItem[]>('/engagement/events/upcoming'),
    apiGet<{ items: ShortItem[] }>('/shorts/feed?limit=4'),
    apiGet<HomeSettings>('/engagement/home'),
  ]);

  const blogs = blogsRes?.items ?? [];
  const upcomingEvents = (events ?? []).slice(0, 4);
  const shorts = shortsRes?.items ?? [];
  const desktopHeroImages = extractImageList(homeSettings?.['website.heroDesktopImages']);
  const mobileHeroImages = extractImageList(homeSettings?.['website.heroMobileImages']);

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. Separate Desktop (Full-Bleed) & Mobile (Dedicated Card) Sliding Hero Banner */}
      <section className="w-full">
        <HeroSlider desktopImages={desktopHeroImages} mobileImages={mobileHeroImages} />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mt-5 flex flex-col justify-between gap-4 border-b border-[#E2EEF8] pb-6 sm:mt-6 sm:gap-5 sm:pb-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[#002970] sm:text-3xl lg:text-4xl">
                {uiLang === 'en' ? (
                  <>
                    Acting Auditions, <span className="text-[#00BAF2]">Kalyan Bima</span> &amp; Odisha Media
                  </>
                ) : (
                  tSite(uiLang, 'HeroTitle')
                )}
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-base">
                {tSite(
                  uiLang,
                  'HeroSubtitle',
                  'Apply for verified film & stage auditions, protect your family with Jatra Kalyan Bima up to ₹10,00,000, and watch official Aditya Entertainment releases.',
                )}
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <PlayStoreBadge />
              <Link
                href="/videos"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#002970]/15 bg-white px-5 py-3 text-xs font-bold text-[#002970] transition-colors hover:border-[#00BAF2] hover:text-[#00BAF2]"
              >
                <T k="Video Gallery" /><ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
      {/* 2. Asymmetric Split: Kalyan Bima Insurance + Acting Audition Flow */}
      <section className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2EEF8] border-l-4 border-l-[#00BAF2] bg-white p-6 sm:p-8 lg:col-span-7">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00BAF2]">
            <T k="Artist Welfare" />
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#002970]">
            <T k="Jatra Kalyan Bima Insurance" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T k="Dedicated accident and family protection for Jatra actors, musicians, costume staff, and stage crew — with instant digital policy cards inside the Android app." />
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-xs font-bold text-[#002970]">
            <span className="rounded-lg bg-[#F5F9FE] px-3 py-2"><T k="Silver · ₹365/yr" /></span>
            <span className="rounded-lg bg-[#E8F6FF] px-3 py-2"><T k="Gold · ₹750/yr" /></span>
            <span className="rounded-lg bg-[#F5F9FE] px-3 py-2"><T k="Platinum · ₹1,200/yr" /></span>
          </div>
          <div className="mt-6">
            <Link
              href="/about#download"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002970] hover:text-[#00BAF2]"
            >
              <T k="Apply for Kalyan Bima in App" /><ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#002970]">
            <T k="Casting & Talent" />
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#002970]">
            <T k="Acting Audition Form" />
          </h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#002970] text-xs font-bold text-white">1</span>
              <span><T k="Choose your preferred role category & district" /></span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#002970] text-xs font-bold text-white">2</span>
              <span><T k="Submit stage experience & audition link" /></span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#00BAF2] text-xs font-bold text-white">3</span>
              <span><T k="Track live casting review status in the app" /></span>
            </li>
          </ol>
          <div className="mt-6">
            <Link
              href="/about#download"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#002970] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#00BAF2]"
            >
              <T k="Open Audition Form" /><ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Official Video Gallery & Jatra Shorts */}
      <section className="mt-12 rounded-2xl border border-[#DCEEFF] bg-gradient-to-br from-[#F0F7FF] via-white to-[#E6F4FF] p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#00BAF2]">
              <T k="Aditya Entertainment" />
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-[#002970] sm:text-2xl">
              {tSite(uiLang, 'Video Gallery & Jatra Shorts')}
            </h2>
          </div>
          <Link
            href="/videos"
            className="inline-flex items-center gap-1 rounded-full bg-[#00BAF2] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#009FD4]"
          >
            {tSite(uiLang, 'Watch All Videos')} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {shorts.length === 0 ? (
          <p className="text-sm text-slate-600">
            <T k="Watch Sambalpuri songs, Odia comedy sketches, and Aditya Entertainment releases in our Video Gallery." />
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shorts.map((s) => (
              <Link
                key={s.id}
                href="/videos"
                className="group overflow-hidden rounded-xl border border-[#DCEEFF] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#00BAF2] hover:shadow-md"
              >
                <ShortPoster posterUrl={s.videoMedia?.posterUrl} />
                <div className="p-3.5">
                  {s.troupe && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0082B8]">
                      {s.troupe.name}
                      {s.troupe.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
                    </p>
                  )}
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-[#002970]">
                    {s.caption ?? tSite(uiLang, 'Community Highlight')}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {s.viewCount}</span>
                    <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" /> {s.likeCount}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 4. Consistent Blog Section (Same BlogCard design as /blog) */}
      <section className="mt-12 border-t border-[#E2EEF8] pt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#00BAF2]">
              <T k="Aditya Media Editorial" />
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-[#002970] sm:text-2xl">
              <T k="Latest from the Blog" />
            </h2>
          </div>
          <Link
            href={{ pathname: '/blog', query: localeQuery }}
            className="inline-flex items-center gap-1 rounded-full border border-[#002970]/15 bg-white px-4 py-2 text-xs font-bold text-[#002970] transition-colors hover:border-[#00BAF2] hover:text-[#00BAF2]"
          >
            <T k="View All Blogs" /> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {blogs.length === 0 ? (
          <p className="text-sm text-slate-500"><T k="No blog posts published yet." /></p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {blogs.slice(0, 6).map((a) => (
              <BlogCard key={a.id} article={a} lang={uiLang} localeQuery={localeQuery} />
            ))}
          </div>
        )}
      </section>

      {/* 4.5 Upcoming Jatra Events (Home Page Only) */}
      {upcomingEvents.length > 0 && (
        <section className="mt-12 rounded-2xl border border-[#E2EEF8] bg-white p-5 sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
              <Calendar className="h-5 w-5 text-[#00BAF2]" /><T k="Upcoming Jatra Events" />
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {upcomingEvents.map((ev) => {
              const dt = new Date(ev.startsAt);
              return (
                <div key={ev.id} className="flex items-center gap-4 rounded-xl border border-[#EEF6FF] bg-[#F8FBFF] p-3.5">
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#E8F6FF] text-[#002970]">
                    <span className="text-[10px] font-bold uppercase">{dt.toLocaleDateString(locale, { month: 'short', timeZone: 'Asia/Kolkata' })}</span>
                    <span className="text-base font-extrabold leading-none">{dt.toLocaleDateString(locale, { day: 'numeric', timeZone: 'Asia/Kolkata' })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{ev.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0 text-[#00BAF2]" />
                      <span className="truncate">{[ev.venue, ev.district].filter(Boolean).join(', ') || tSite(uiLang, 'Odisha')}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Featured YouTube & Studio Releases */}
      <section className="mt-12 rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#002970]">
              <T k="Official Studio Showcase" />
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[#002970] sm:text-2xl">
              <T k="Popular on Aditya Entertainment" />
            </h2>
          </div>
          <Link
            href="/videos"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#002970] px-4 py-2 text-xs font-bold text-white hover:bg-[#00BAF2]"
          >
            <T k="All Videos" /><ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            {
              title: 'Mann Karuchhe Thei Thei — Sambalpuri Song',
              meta: 'Music · 04:12 · Aseema Panda & Ruku Suna',
              href: 'https://www.youtube.com/watch?v=D8XJkADd0Vk',
            },
            {
              title: 'Kisti Ru Sasti — Full Comedy Episode',
              meta: 'Comedy & Entertainment · 03:45 · Purna Chandra',
              href: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
            },
            {
              title: 'Pension Dela Tension — Aditya Entertainment',
              meta: 'Comedy & Entertainment · 05:30 · Mahesh Dash',
              href: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
            },
          ].map((vid) => (
            <a
              key={vid.title}
              href={vid.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-[#D2EBFF] bg-white p-4 transition-colors hover:border-[#00BAF2]"
            >
              <p className="text-sm font-bold text-[#002970]"><T k={vid.title} /></p>
              <p className="mt-1.5 text-xs text-slate-500"><T k={vid.meta} /></p>
            </a>
          ))}
        </div>
      </section>

      {/* 5.5 Kalyan Bima Insurance Showcase (Paytm Insurance Style) */}
      <section className="mt-12 overflow-hidden rounded-2xl border border-[#CBE9FF] bg-gradient-to-br from-[#EBF7FF] via-[#F7FBFF] to-white p-6 sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE9FF] bg-white px-3 py-1 text-xs font-bold text-[#002970] shadow-sm">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <T k="Aditya Media · Kalyan Bima" />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold leading-tight text-[#002970] sm:text-3xl">
              {uiLang === 'en'
                ? <>Insurance ka <span className="text-[#00BAF2]">Super Market</span></>
                : <T k="Insurance ka Super Market" />}
            </h2>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600">
              <T k="A Smart, Simple & Transparent Platform to Explore & Claim Kalyan Bima Coverage up to ₹10 Lakh for Artists, Performers & Families." />
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-[#002970] bg-white px-5 py-2.5 text-xs font-bold text-[#002970] shadow-sm transition-all hover:bg-[#002970] hover:text-white"
              >
                <T k="Get It Now" /><ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <span className="text-xs font-semibold text-emerald-600">
                <T k="✓ Instant Digital Policy Card" />
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-6">
            {[
              {
                title: 'Family & Health',
                desc: 'Up to ₹10 Lakh cashless cover',
                badge: 'Verified',
              },
              {
                title: 'Artist & Stage',
                desc: 'Tour & performance protection',
                badge: 'Popular',
              },
              {
                title: '24/7 Claim Help',
                desc: 'Fast digital claim support',
                badge: 'Instant',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#DCEEFF] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#00BAF2] hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <BadgeCheck className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-[#E6F4FF] px-2 py-0.5 text-[10px] font-bold text-[#0082B8]">
                    <T k={item.badge} />
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-[#002970]"><T k={item.title} /></p>
                <p className="mt-1 text-xs text-slate-500"><T k={item.desc} /></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5.6 Android App Showcase with Phone Mockup */}
      <section className="mt-12 overflow-hidden rounded-2xl border border-[#DCEEFF] bg-gradient-to-br from-[#F0F7FF] via-white to-[#E6F4FF] p-6 sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#00BAF2]">
              <T k="Official Android App" />
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold leading-tight text-[#002970] sm:text-3xl">
              {tSite(uiLang, 'Aditya Media in Your Pocket')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              <T k="Apply for Acting Auditions, watch Jatra Shorts, play the free Dainika Quiz, and manage your Kalyan Bima policy card — all in one fast, smooth app." />
            </p>
            <ul className="mt-4 space-y-2 text-xs font-semibold text-[#002970]">
              <li className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-[#00BAF2]" />
                <T k="Direct Audition Application & Status Tracking" />
              </li>
              <li className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-[#00BAF2]" />
                <T k="Daily Streak Rewards & Free Dainika Quiz" />
              </li>
              <li className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-[#00BAF2]" />
                <T k="100% Odia & English Bilingual Experience" />
              </li>
            </ul>
            <div className="mt-6">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-[#002970] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#00BAF2]"
              >
                <T k="Download Android App" /><ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-6">
            <AndroidPhoneMockup />
          </div>
        </div>
      </section>

      {/* 6. Frequently Asked Questions (SEO + User Clarity) */}
      <section className="mt-12 border-t border-[#E2EEF8] pt-10">
        <h2 className="text-xl font-extrabold text-[#002970] sm:text-2xl">
          <T k="Frequently Asked Questions" />
        </h2>
        <div className="mt-5 divide-y divide-[#E2EEF8] rounded-2xl border border-[#E2EEF8] bg-white px-6">
          {[
            {
              q: 'How do I apply for acting auditions on Aditya Media?',
              a: 'Download the Aditya Media Android app, sign in with your mobile number or Gmail, open Acting Calls, and submit the structured Audition Application form.',
            },
            {
              q: 'What does Jatra Kalyan Bima Insurance cover?',
              a: 'Kalyan Bima provides accident and family welfare coverage up to ₹10,00,000 across Silver (₹365/yr), Gold (₹750/yr), and Platinum (₹1,200/yr) plans for registered stage artists.',
            },
            {
              q: 'Is Dainika Quiz free for all users?',
              a: 'Yes, Dainika Quiz and the daily leaderboard are 100% free for all users, with Puraskara streak rewards.',
            },
            {
              q: 'How is my personal data protected?',
              a: 'Aditya Food & Media complies with India’s DPDP Act, 2023. All traffic is encrypted via HTTPS and we never sell personal data.',
            },
          ].map((faq) => (
            <details key={faq.q} className="group py-4">
              <summary className="cursor-pointer list-none text-sm font-bold text-[#002970] group-open:text-[#00BAF2]">
                <T k={faq.q} />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-600"><T k={faq.a} /></p>
            </details>
          ))}
        </div>
      </section>

      {/* JSON-LD Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'Aditya Foods & Media',
            url: 'https://adityafoodsandmedia.com',
            email: 'contact@adityafoodsandmedia.com',
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Bhubaneswar',
              addressRegion: 'Odisha',
              addressCountry: 'IN',
            },
          }),
        }}
      />
      </div>
    </div>
  );
}
