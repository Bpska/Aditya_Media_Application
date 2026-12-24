import T from '@/components/T';
import MediaBranchLogo from '@/components/MediaBranchLogo';
import { mediaBranches } from '@/lib/media-branches';
import Link from 'next/link';
import { isSiteLang, SITE_LOCALE, tSite } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';
import AndroidPhoneMockup from '@/components/AndroidPhoneMockup';
import ShortPoster from '@/components/ShortPoster';
import BlogCard from '@/components/BlogCard';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Calendar,
  Clapperboard,
  Eye,
  Gift,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  MapPin,
  Play,
  Sparkles,
  Stethoscope,
  Sun,
  Trophy,
} from 'lucide-react';
import { apiGet, getWebsiteConfig, mediaUrl } from '@/lib/api';
import type { WebsiteArticle } from '@/lib/article';
import { PlayStoreBadge } from '@/components/Footer';
import HeroSlider, { type HeroSlideInput } from '@/components/HeroSlider';
import WebsiteArtwork from '@/components/WebsiteArtwork';
import Reveal from '@/components/Reveal';

type EventItem = {
  id: string;
  title: string;
  district: string | null;
  venue: string | null;
  startsAt: string;
};

type ShortItem = {
  id: string;
  caption: string | null;
  viewCount: number;
  likeCount: number;
  videoMedia?: { posterUrl?: string | null } | null;
  troupe?: { name: string; isVerified?: boolean } | null;
};

const SERVICE_ICONS = {
  stethoscope: { icon: Stethoscope, accent: 'bg-subtle text-brown ring-line/60' },
  clapperboard: { icon: Clapperboard, accent: 'bg-blue-50 text-blue-700 ring-blue-200/60' },
  help: { icon: HelpCircle, accent: 'bg-subtle text-brown ring-line/60' },
  image: { icon: ImageIcon, accent: 'bg-subtle text-brown ring-line/60' },
  gift: { icon: Gift, accent: 'bg-subtle text-brown ring-line/60' },
  badge: { icon: BadgeCheck, accent: 'bg-subtle text-brown ring-line/60' },
  award: { icon: Award, accent: 'bg-sky-50 text-sky-700 ring-sky-200/60' },
  sun: { icon: Sun, accent: 'bg-subtle text-brown ring-line/60' },
  sparkles: { icon: Sparkles, accent: 'bg-cyan-50 text-cyan-700 ring-cyan-200/60' },
} as const;

const DEFAULT_SERVICES = [
  {
    icon: 'stethoscope',
    badge: 'Health & Care',
    title: 'Medical & Doctor Consultancy',
    desc: 'Verified Ama Sarira health guides, body parts & disease awareness in Odia, plus direct doctor consultancy in the app.',
  },
  {
    icon: 'clapperboard',
    badge: 'Casting',
    title: 'Acting Auditions',
    desc: 'Verified film, theatre, and Jatra auditions across Odisha with instant serial number confirmation and live tracking.',
  },
  {
    icon: 'help',
    badge: 'Free Daily',
    title: 'Daily Quiz & Leaderboard',
    desc: 'Category-wise free daily quizzes on Odisha culture, Jatra, and current affairs with points and community leaderboards.',
  },
  {
    icon: 'image',
    badge: 'Festival Studio',
    title: 'Greeting Card Studio',
    desc: 'Create and share personalized Rath Yatra, Raja, Nuakhai, and Odisha festival posters directly from the app.',
  },
  {
    icon: 'gift',
    badge: 'Puraskara',
    title: 'Rewards Wallet & Streaks',
    desc: 'Collect daily streak points, invite friends with your referral code, and redeem official Aditya Media rewards.',
  },
  {
    icon: 'sun',
    badge: 'Astrology',
    title: 'Daily Rasi Phal & Panchang',
    desc: 'Personalized daily horoscope across all 12 Rasi signs in Odia, English, and Hindi with Bhubaneswar Panchang.',
  },
];

const DEFAULT_STATS = [
  { value: '30', label: 'Odisha Districts Covered' },
  { value: '50K+', label: 'Active Community Readers' },
  { value: '500+', label: 'Auditions & Casting Calls' },
  { value: '3 Languages', label: 'Odia · English · Hindi' },
];

const DEFAULT_ACHIEVEMENTS = [
  {
    title: 'Odisha Cultural & Digital Media Recognition',
    subtitle: 'Connecting regional artists, Jatra troupes, and families across all 30 districts of Odisha.',
    year: '2026',
    image: '',
    link: '/about',
  },
  {
    title: 'Verified Acting & Talent Discovery Hub',
    subtitle: 'Structured digital auditions with unique serial number tracking and transparent casting updates.',
    year: '2025',
    image: '',
    link: '/services',
  },
  {
    title: 'Ama Sarira Community Health Initiative',
    subtitle: 'Accessible Odia-language body guides, preventive awareness, and direct doctor consultation.',
    year: '2026',
    image: '',
    link: '/services',
  },
];

function extractImageList(raw: unknown): HeroSlideInput[] {
  if (!Array.isArray(raw)) return [];
  const out: HeroSlideInput[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ src: mediaUrl(item) ?? item.trim() });
    } else if (
      item &&
      typeof item === 'object' &&
      typeof (item as { image?: unknown }).image === 'string'
    ) {
      const image = (item as { image: string }).image.trim();
      const link =
        typeof (item as { link?: unknown }).link === 'string'
          ? (item as { link: string }).link.trim()
          : undefined;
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

  const [blogsRes, events, shortsRes, websiteCfg] = await Promise.all([
    apiGet<{ items: WebsiteArticle[] }>('/articles?kind=blog&sort=latest&limit=4'),
    apiGet<EventItem[]>('/engagement/events/upcoming'),
    apiGet<{ items: ShortItem[] }>('/shorts/feed?limit=4'),
    getWebsiteConfig(),
  ]);

  const blogs = blogsRes?.items ?? [];
  const upcomingEvents = (events ?? []).slice(0, 4);
  const shorts = shortsRes?.items ?? [];

  const desktopHeroImages = extractImageList(websiteCfg?.['website.heroDesktopImages']);
  const mobileHeroImages = extractImageList(websiteCfg?.['website.heroMobileImages']);
  const heroOpeningImage = websiteCfg?.['website.pageImages']?.homeHero;
  const heroLead = heroOpeningImage === null
    ? undefined
    : { src: mediaUrl(heroOpeningImage) ?? '/editorial/odisha-studio.webp', alt: heroOpeningImage ? 'Aditya Media' : 'A cinema camera on a production set' };
  const customHeroTitle = websiteCfg?.['website.heroTitle']?.trim() || '';
  const customHeroSubtitle = websiteCfg?.['website.heroSubtitle']?.trim() || '';

  const sec = {
    showHero: websiteCfg?.['website.sections']?.showHero !== false,
    showStats: websiteCfg?.['website.sections']?.showStats !== false,
    showAchievements: websiteCfg?.['website.sections']?.showAchievements !== false,
    showHighlights: websiteCfg?.['website.sections']?.showHighlights !== false,
    showServices: websiteCfg?.['website.sections']?.showServices !== false,
    showBlogs: websiteCfg?.['website.sections']?.showBlogs !== false,
    showVideos: websiteCfg?.['website.sections']?.showVideos !== false,
    showAppShowcase: websiteCfg?.['website.sections']?.showAppShowcase !== false,
    showFaqs: websiteCfg?.['website.sections']?.showFaqs !== false,
  };

  const stats =
    Array.isArray(websiteCfg?.['website.stats']) && websiteCfg['website.stats'].length > 0
      ? websiteCfg['website.stats']
      : DEFAULT_STATS;

  const achievements =
    Array.isArray(websiteCfg?.['website.achievements']) &&
    websiteCfg['website.achievements'].length > 0
      ? websiteCfg['website.achievements'].map((a) => ({
          ...a,
          image: mediaUrl(a.image) ?? '',
        }))
      : DEFAULT_ACHIEVEMENTS;

  const services =
    Array.isArray(websiteCfg?.['website.services']) && websiteCfg['website.services'].length > 0
      ? websiteCfg['website.services'].slice(0, 6)
      : DEFAULT_SERVICES;

  const featuredMedia =
    Array.isArray(websiteCfg?.['website.featuredVideos']) &&
    websiteCfg['website.featuredVideos'].length > 0
      ? websiteCfg['website.featuredVideos'].map((v) => ({
          title: v.title,
          meta: v.meta || 'Aditya Entertainment',
          href: v.url || '/media',
          thumb: mediaUrl(v.thumb) ?? undefined,
        }))
      : [
          {
            title: 'Mann Karuchhe Thei Thei — Sambalpuri Song',
            meta: 'Music · 04:12 · Aseema Panda & Ruku Suna',
            href: 'https://www.youtube.com/watch?v=D8XJkADd0Vk',
            thumb: undefined,
          },
          {
            title: 'Kisti Ru Sasti — Full Comedy Episode',
            meta: 'Comedy & Entertainment · 03:45 · Purna Chandra',
            href: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
            thumb: undefined,
          },
          {
            title: 'Pension Dela Tension — Aditya Entertainment',
            meta: 'Comedy & Entertainment · 05:30 · Mahesh Dash',
            href: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
            thumb: undefined,
          },
        ];

  const faqs =
    Array.isArray(websiteCfg?.['website.faqs']) && websiteCfg['website.faqs'].length > 0
      ? websiteCfg['website.faqs']
      : [
          {
            q: 'How do I apply for acting auditions on Aditya Media?',
            a: 'Download the Aditya Media Android app, sign in with your WhatsApp number, open Acting Calls, and submit the Audition Application form. You immediately receive a unique Audition Serial Number on screen and by email.',
          },
          {
            q: 'How do I track my audition application status?',
            a: 'Open Acting Calls -> My Applications inside the Aditya Media app to view your Audition Pass Card, Serial Number, and real-time review status from the casting team.',
          },
          {
            q: 'Is Dainika Quiz free for all users?',
            a: 'Yes, Dainika Quiz and the daily leaderboard are 100% free for all users, with Puraskara streak rewards and category-wise questions.',
          },
          {
            q: 'What is Ama Sarira Medical & Doctor Consultancy?',
            a: 'Ama Sarira provides verified Odia-language body parts guides, preventive health tips, and disease awareness for free, along with direct doctor consultancy inside the app.',
          },
          {
            q: 'Where can I watch Aditya Media songs, comedy, and Jatra videos?',
            a: 'Visit the Media page on adityamedia.in or open the Community tab in the Android app to watch official Sambalpuri songs, Odia comedy episodes, Jatra stage highlights, and studio releases category-wise.',
          },
          {
            q: 'Does Aditya Media support Odia, English, and Hindi?',
            a: 'Yes. Both the website and the Android app let you switch seamlessly between Odia (ଓଡ଼ିଆ), English, and Hindi (हिन्दी), including daily Rasi Phal and local news.',
          },
          {
            q: 'How do I check upcoming Jatra and community events?',
            a: 'Open Our Events in the Aditya Media app or website to see upcoming Jatra shows, district cultural programs, and special Aditya Media events with dates and venues.',
          },
          {
            q: 'How is my personal data protected and can I delete my account?',
            a: 'Aditya Media complies with India’s DPDP Act, 2023. All traffic is encrypted via HTTPS, we never sell personal data, and you can delete your account and data anytime from Profile -> Account Deletion in the app.',
          },
        ];

  const branches = mediaBranches(websiteCfg);
  const cmsLinks = websiteCfg?.['website.links'];
  const pageCopy = websiteCfg?.['website.pageCopy'];
  const heroKicker = pageCopy?.heroKicker?.trim() || '';
  const heroAccent = pageCopy?.heroAccent?.trim() || '';
  const appDownloadUrl = cmsLinks?.appDownloadUrl?.trim() || undefined;
  const heroSecondaryLabel = cmsLinks?.heroSecondaryLabel?.trim() || '';
  const heroSecondaryUrl = cmsLinks?.heroSecondaryUrl?.trim() || '/media';
  const logoUrl = mediaUrl(websiteCfg?.['website.logoUrl']) ?? undefined;
  const heroSecondaryExternal = /^https?:\/\//i.test(heroSecondaryUrl);

  return (
    <div className="w-full overflow-x-hidden">
      {sec.showHero && (
        <section className="editorial-hero home-feature">
          <div className="feature-stage">
            <div className="editorial-shell feature-copy site-rise">
              <p className="editorial-kicker">
                {heroKicker || <T k="Aditya Media · Odisha" />}
              </p>
              <h1 className="editorial-title mt-4">
                {customHeroTitle || <T k="Stories from Odisha." />}
                <br />
                <em>{heroAccent || <T k="Made for you." />}</em>
              </h1>
              <p className="mt-5 max-w-md text-base leading-7 text-white/90">
                {customHeroSubtitle || tSite(uiLang, 'HeroSubtitle', 'Watch Odia entertainment, follow local news and explore acting auditions and Ama Sarira health services.')}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {heroSecondaryExternal ? (
                  <a href={heroSecondaryUrl} target="_blank" rel="noreferrer" className="editorial-link">
                    <Play size={16} fill="currentColor" aria-hidden /> {heroSecondaryLabel || <T k="Explore Media" />}
                  </a>
                ) : (
                  <Link href={heroSecondaryUrl} className="editorial-link">
                    <Play size={16} fill="currentColor" aria-hidden /> {heroSecondaryLabel || <T k="Explore Media" />}
                  </Link>
                )}
                <PlayStoreBadge href={appDownloadUrl} />
              </div>
            </div>
            <div className="home-slideshow">
              <HeroSlider desktopImages={desktopHeroImages} mobileImages={mobileHeroImages} lead={heroLead} />
            </div>
          </div>
          {sec.showStats && stats.length > 0 && (
            <div className="impact-band">
              <dl className="editorial-shell hero-stats">
                {stats.map((stat, index) => (
                  <div key={`${stat.label}-${index}`}>
                    <dt className="order-2 text-sm text-muted"><T k={stat.label} /></dt>
                    <dd className="font-display text-3xl font-bold text-brown">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      )}

      <div className="editorial-shell home-sections space-y-16 py-10 sm:py-14">
        {branches.length > 0 && (
          <Reveal>
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl"><T k="Media branches" /></h2>
              <Link href="/media" className="inline-flex items-center gap-2 font-bold text-brown hover:underline"><T k="Explore Media" /> <ArrowRight size={17} aria-hidden /></Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {branches.map((branch) => (
                <Link key={branch.id} href={`/media#${branch.id}`} className="network-link flex items-center gap-4 p-4 sm:p-6">
                  <MediaBranchLogo logo={branch.logo} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-ink sm:text-xl">{branch.name}</h3>
                    {branch.description && <p className="mt-1 text-sm leading-6 text-muted">{branch.description}</p>}
                  </div>
                  <ArrowRight className="shrink-0 text-brown" size={18} aria-hidden />
                </Link>
              ))}
            </div>
          </section>
          </Reveal>
        )}
        {/* 2. Achievements & Awards Image Gallery (Admin Controlled) */}
        {sec.showAchievements && achievements.length > 0 && (
          <Reveal>
          <section>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brown ring-1 ring-line/70">
                  <Trophy className="h-3.5 w-3.5" />
                  <T k="Our Milestones" />
                </span>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brown-deep sm:text-3xl">
                  <T k="Achievements & Recognition" />
                </h2>
              </div>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brown transition-colors hover:text-amber"
              >
                <T k="About Aditya Media" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((ach, idx) => {
                const CardTag = ach.link ? 'a' : 'div';
                const linkProps = ach.link
                  ? {
                      href: ach.link,
                      target: ach.link.startsWith('http') ? '_blank' : undefined,
                      rel: ach.link.startsWith('http') ? 'noreferrer' : undefined,
                    }
                  : {};
                return (
                  <CardTag
                    key={`${ach.title}-${idx}`}
                    {...linkProps}
                    className="group overflow-hidden rounded-2xl border border-line bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-amber hover:shadow-lg"
                  >
                    {ach.image ? (
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brown-deep">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ach.image}
                          alt={ach.title || 'Aditya Media Achievement'}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {ach.year && (
                          <span className="absolute left-3 top-3 rounded-full bg-brown-deep/85 px-3 py-1 text-[11px] font-bold text-gold backdrop-blur-xs">
                            {ach.year}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="relative flex aspect-[16/7] items-center justify-between bg-gradient-to-br from-brown-deep via-[#002E8A] to-[#0077C2] px-6 text-white">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                          <Trophy className="h-6 w-6 text-gold" />
                        </div>
                        {ach.year && (
                          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-100">
                            {ach.year}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-5">
                      <h3 className="text-base font-extrabold text-brown-deep group-hover:text-[#0077C2]">
                        {ach.title}
                      </h3>
                      {ach.subtitle && (
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {ach.subtitle}
                        </p>
                      )}
                    </div>
                  </CardTag>
                );
              })}
            </div>
          </section>
          </Reveal>
        )}

        {/* 3. Dynamic Services Bento Grid */}
        {sec.showServices && services.length > 0 && (
          <Reveal delay={60}>
          <section>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber">
                  <T k="Aditya Media Ecosystem" />
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-brown-deep sm:text-3xl">
                  <T k="Platform Services" />
                </h2>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 rounded-full bg-brown px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-amber"
              >
                <T k="All Services" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="service-grid">
              {services.map((svc, idx) => {
                const meta =
                  SERVICE_ICONS[(svc.icon as keyof typeof SERVICE_ICONS) ?? 'sparkles'] ??
                  SERVICE_ICONS.sparkles;
                const Icon = meta.icon;
                return (
                  <Link
                    key={`${svc.title}-${idx}`}
                    href="/services"
                    className="service-tile group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-subtle text-brown transition-colors group-hover:bg-brown group-hover:text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        {svc.badge && (
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${meta.accent}`}
                          >
                            <T k={svc.badge} />
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 text-base font-extrabold text-brown-deep">
                        <T k={svc.title} />
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        <T k={svc.desc} />
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
          </Reveal>
        )}

        {/* 4. Featured Split: Ama Sarira Health + Acting Audition Flow */}
        {sec.showHighlights && (
          <Reveal delay={60}>
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-line bg-white p-7 shadow-xs lg:col-span-7 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brown">
                <Stethoscope className="h-3.5 w-3.5" />
                <T k="Health & Care" />
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-brown-deep">
                <T k="Medical & Doctor Consultancy" />
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                <T k="Read verified Ama Sarira health guides, body parts & disease awareness for free; subscribed members get direct doctor consultancy in the app." />
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-bold text-brown">
                <span className="rounded-xl bg-page px-3.5 py-2 ring-1 ring-line">
                  <T k="Body Parts Guide" />
                </span>
                <span className="rounded-xl bg-subtle px-3.5 py-2 ring-1 ring-line">
                  <T k="Disease Awareness" />
                </span>
                <span className="rounded-xl bg-subtle px-3.5 py-2 text-brown ring-1 ring-line/70">
                  <T k="Doctor Consultancy" />
                </span>
              </div>
              <div className="mt-6">
                <Link
                  href="/services"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brown hover:text-amber"
                >
                  <T k="Explore All Services" /> <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-brown-deep to-brown p-7 text-white shadow-md lg:col-span-5 sm:p-8">
              <WebsiteArtwork config={websiteCfg} placement="home" className="mb-5" />
              <p className="text-xs font-bold uppercase tracking-wider text-amber-bright">
                <T k="Casting & Talent" />
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold">
                <T k="Acting Audition Form" />
              </h2>
              <ol className="mt-5 space-y-3.5 text-sm text-sky-100">
                <li className="flex items-start gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold text-white">
                    1
                  </span>
                  <span><T k="Choose your preferred role category & district" /></span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold text-white">
                    2
                  </span>
                  <span><T k="Submit stage experience & receive your unique Serial Number" /></span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold text-xs font-bold text-brown-deep">
                    3
                  </span>
                  <span><T k="Track live casting review status in the app" /></span>
                </li>
              </ol>
              <div className="mt-6">
                <Link
                  href="/about#download"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-brown-deep transition-colors hover:bg-white"
                >
                  <T k="Open Audition Form" /> <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>
          </Reveal>
        )}

        {/* 5. Cinematic Dark Media Hub (Renamed from Video Gallery) */}
        {sec.showVideos && (
          <Reveal delay={60}>
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#001233] via-brown-deep to-brown p-6 text-white shadow-lg sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <Play className="h-3 w-3 fill-current" />
                  <T k="Aditya Entertainment Studio" />
                </span>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  <T k="Media" />
                </h2>
                <p className="mt-1 text-sm text-sky-100/80">
                  <T k="Official Sambalpuri songs, Odia comedy sketches, Jatra highlights & studio releases." />
                </p>
              </div>
              <Link
                href="/media"
                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-brown-deep transition-colors hover:bg-white"
              >
                <T k="Open Media Hub" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {shorts.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {shorts.map((s) => (
                  <Link
                    key={s.id}
                    href="/media"
                    className="liquid-glass-dark group overflow-hidden rounded-2xl transition-all hover:-translate-y-1"
                  >
                    <ShortPoster posterUrl={s.videoMedia?.posterUrl} />
                    <div className="p-3.5">
                      {s.troupe && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-100">
                          {s.troupe.name}
                          {s.troupe.isVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-amber-bright" />
                          )}
                        </p>
                      )}
                      <p className="mt-1 line-clamp-1 text-sm font-semibold text-white">
                        {s.caption ?? tSite(uiLang, 'Community Highlight')}
                      </p>
                      <div className="mt-2 flex items-center gap-3 text-[11px] text-sky-100/75">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {s.viewCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3 w-3" /> {s.likeCount}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {featuredMedia.map((vid, idx) => (
                <a
                  key={`${vid.title}-${idx}`}
                  href={vid.href}
                  target={vid.href.startsWith('http') ? '_blank' : undefined}
                  rel={vid.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="liquid-glass-dark group overflow-hidden rounded-2xl transition-all hover:-translate-y-1"
                >
                  {vid.thumb && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={vid.thumb}
                      alt={vid.title}
                      className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="p-4">
                    <p className="text-sm font-bold text-white group-hover:text-amber-bright">
                      <T k={vid.title} />
                    </p>
                    <p className="mt-1.5 text-xs text-sky-100/75">
                      <T k={vid.meta} />
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </section>
          </Reveal>
        )}

        {/* 6. Editorial Blog Section */}
        {sec.showBlogs && (
          <Reveal delay={60}>
          <section>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber">
                  <T k="Aditya Media Editorial" />
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-brown-deep sm:text-3xl">
                  <T k="Latest from the Blog" />
                </h2>
              </div>
              <Link
                href={{ pathname: '/blog', query: localeQuery }}
                className="inline-flex items-center gap-1.5 rounded-full bg-brown px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-amber"
              >
                <T k="More Blogs" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {blogs.length === 0 ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-sm text-slate-500">
                <T k="No blog posts published yet." />
              </p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {blogs.slice(0, 4).map((a) => (
                  <BlogCard key={a.id} article={a} lang={uiLang} localeQuery={localeQuery} />
                ))}
              </div>
            )}
          </section>
          </Reveal>
        )}

        {/* Upcoming Jatra Events */}
        {upcomingEvents.length > 0 && (
          <Reveal delay={60}>
          <section className="rounded-3xl border border-line bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-brown-deep">
                <Calendar className="h-5 w-5 text-amber" />
                <T k="Upcoming Jatra Events" />
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {upcomingEvents.map((ev) => {
                const dt = new Date(ev.startsAt);
                return (
                  <div
                    key={ev.id}
                    className="flex items-center gap-4 rounded-2xl border border-subtle bg-page p-4"
                  >
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-brown text-center text-white">
                      <span className="text-[10px] font-bold uppercase text-sky-100">
                        {dt.toLocaleDateString(locale, { month: 'short' })}
                      </span>
                      <span className="text-lg font-extrabold leading-none">{dt.getDate()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-brown-deep">{ev.title}</p>
                      {(ev.venue || ev.district) && (
                        <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-amber" />
                          {[ev.venue, ev.district].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          </Reveal>
        )}

        {/* 7. Android App Showcase with Interactive Phone Mockup */}
        {sec.showAppShowcase && (
          <Reveal delay={60}>
          <section className="liquid-glass overflow-hidden rounded-3xl p-7 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="text-xs font-bold uppercase tracking-wider text-amber">
                  <T k="Official Android App" />
                </p>
                <h2 className="mt-2 text-2xl font-extrabold leading-tight text-brown-deep sm:text-3xl">
                  {tSite(uiLang, 'Aditya Media in Your Pocket')}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  <T k="Apply for Acting Auditions, watch Jatra Shorts, play the free Dainika Quiz, and read daily Rasi Phal & Ama Sarira health guides — all in one fast, smooth app." />
                </p>
                <ul className="mt-5 space-y-2.5 text-xs font-semibold text-brown">
                  <li className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-amber" />
                    <T k="Direct Audition Application & Instant Serial Number" />
                  </li>
                  <li className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-amber" />
                    <T k="Daily Streak Rewards & Free Category-Wise Quiz" />
                  </li>
                  <li className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-amber" />
                    <T k="100% Odia, English & Hindi Bilingual Experience" />
                  </li>
                </ul>
                <div className="mt-6">
                  {appDownloadUrl && /^https?:\/\//i.test(appDownloadUrl) ? (
                    <a
                      href={appDownloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-brown px-6 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber"
                    >
                      <T k="Download Android App" /> <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <Link
                      href={appDownloadUrl || '/about#download'}
                      className="inline-flex items-center gap-2 rounded-full bg-brown px-6 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber"
                    >
                      <T k="Download Android App" /> <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex justify-center lg:col-span-6 animate-float-slow">
                <AndroidPhoneMockup logoUrl={logoUrl} />
              </div>
            </div>
          </section>
          </Reveal>
        )}

        {/* 8. Dynamic Frequently Asked Questions */}
        {sec.showFaqs && faqs.length > 0 && (
          <Reveal delay={60}>
          <section className="questions pb-4">
            <h2 className="text-2xl font-extrabold text-brown-deep">
              <T k="Frequently Asked Questions" />
            </h2>
            <div className="mt-5 divide-y divide-line rounded-3xl border border-line bg-white px-6 shadow-xs">
              {faqs.map((faq) => (
                <details key={faq.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-brown-deep group-open:text-amber">
                    <span><T k={faq.q} /></span>
                    <span className="shrink-0 text-lg font-normal text-amber transition-transform duration-200 group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-2.5 pr-6 text-sm leading-relaxed text-slate-600">
                    <T k={faq.a} />
                  </p>
                </details>
              ))}
            </div>
          </section>
          </Reveal>
        )}
      </div>
    </div>
  );
}
