import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { getWebsiteConfig } from '@/lib/api';
import WebsiteArtwork from '@/components/WebsiteArtwork';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Clapperboard,
  Gift,
  HelpCircle,
  Image as ImageIcon,
  Sparkles,
  Stethoscope,
  Sun,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Services — Aditya Media',
  description:
    'Explore Acting Auditions, Medical & Doctor Consultancy, Daily Quiz, Greeting Card Studio, Rewards Wallet, Subscriptions, Videos, and Daily Rasi Phal on Aditya Media.',
};

const SERVICES = [
  {
    icon: Stethoscope,
    badge: 'Health & Care',
    accent: 'bg-subtle text-brown',
    title: 'Medical & Doctor Consultancy',
    desc: 'Read verified Ama Sarira health guides, body parts & disease awareness for free; subscribed members get direct doctor consultancy in the app.',
  },
  {
    icon: Clapperboard,
    badge: 'Casting',
    accent: 'bg-blue-50 text-blue-700',
    title: 'Acting Auditions',
    desc: 'Browse verified film and stage calls across Odisha and submit applications directly in the app with live status tracking.',
  },
  {
    icon: HelpCircle,
    badge: 'Free Daily',
    accent: 'bg-subtle text-brown',
    title: 'Daily Quiz & Leaderboard',
    desc: '100% free daily trivia quiz on Odisha cinema, Jatra, and culture with points and live community leaderboard rankings.',
  },
  {
    icon: ImageIcon,
    badge: 'Festival Studio',
    accent: 'bg-subtle text-brown',
    title: 'Greeting Card Studio',
    desc: 'Personalize and share Rath Yatra and Odisha festival posters published directly from our official studio.',
  },
  {
    icon: Gift,
    badge: 'Puraskara',
    accent: 'bg-subtle text-brown',
    title: 'Rewards Wallet, Streak & Refer',
    desc: 'Earn daily login streak points, unlock Puraskara rewards, and invite friends with your personal referral code.',
  },
  {
    icon: BadgeCheck,
    badge: 'Membership',
    accent: 'bg-subtle text-brown',
    title: 'Subscriptions & Plus',
    desc: 'Unlock membership benefits, direct doctor consultancy, ad-free reading, and a verified member badge on your profile.',
  },
  {
    icon: Award,
    badge: 'Videos & Community',
    accent: 'bg-sky-50 text-sky-700',
    title: 'Community & Video Studio',
    desc: 'Watch full-length and short Odisha entertainment videos, Jatra highlights, and official studio announcements.',
  },
  {
    icon: Sun,
    badge: 'Astrology',
    accent: 'bg-subtle text-brown',
    title: 'Daily Rasi Phal & Panchang',
    desc: 'Daily Odia, English & Hindi horoscope across all 12 Rasi signs alongside Bhubaneswar sunrise, sunset, and Panchang timings.',
  },
];

const ICON_MAP = {
  stethoscope: { icon: Stethoscope, accent: 'bg-subtle text-brown' },
  clapperboard: { icon: Clapperboard, accent: 'bg-blue-50 text-blue-700' },
  help: { icon: HelpCircle, accent: 'bg-subtle text-brown' },
  image: { icon: ImageIcon, accent: 'bg-subtle text-brown' },
  gift: { icon: Gift, accent: 'bg-subtle text-brown' },
  badge: { icon: BadgeCheck, accent: 'bg-subtle text-brown' },
  award: { icon: Award, accent: 'bg-sky-50 text-sky-700' },
  sun: { icon: Sun, accent: 'bg-subtle text-brown' },
  sparkles: { icon: Sparkles, accent: 'bg-cyan-50 text-cyan-700' },
} as const;

export const dynamic = 'force-dynamic';

export default async function ServicesPage() {
  const cfg = await getWebsiteConfig();
  const cmsServices = cfg?.['website.services'];
  const items =
    Array.isArray(cmsServices) && cmsServices.length > 0
      ? cmsServices.map((s) => {
          const meta =
            ICON_MAP[(s.icon as keyof typeof ICON_MAP) ?? 'sparkles'] ?? ICON_MAP.sparkles;
          return {
            icon: meta.icon,
            accent: meta.accent,
            badge: s.badge || 'Featured',
            title: s.title,
            desc: s.desc,
          };
        })
      : SERVICES;
  const pageCopy = cfg?.['website.pageCopy'];
  const servicesBadge = pageCopy?.servicesBadge?.trim() || '';
  const servicesTitle = pageCopy?.servicesTitle?.trim() || '';
  const servicesSubtitle = pageCopy?.servicesSubtitle?.trim() || '';
  const appDownloadUrl = cfg?.['website.links']?.appDownloadUrl?.trim() || '/about#download';
  const appExternal = /^https?:\/\//i.test(appDownloadUrl);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Upgraded Hero Banner */}
      <div className="interior-dark flex flex-col gap-6 overflow-hidden text-white shadow-lg md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-100 backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-bright" />
            {servicesBadge || <T k="Aditya Media Ecosystem" />}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {servicesTitle || <T k="All Platform Services" />}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-sky-100/90 sm:text-base">
            {servicesSubtitle || (
              <T k="Every feature of the Aditya Media Android application in one place — from Medical Consultancy and Acting Auditions to daily quizzes, Rasi Phal, and Puraskara rewards." />
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {appExternal ? (
              <a
                href={appDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-amber px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber-hover"
              >
                <T k="Download Android App" /> <ArrowRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link
                href={appDownloadUrl}
                className="inline-flex items-center gap-2 rounded-full bg-amber px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber-hover"
              >
                <T k="Download Android App" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              href="/media"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              <T k="Media" />
            </Link>
          </div>
        </div>
        <WebsiteArtwork config={cfg} placement="services" className="md:w-[42%]" />
      </div>

      {/* Services Grid */}
      <div className="service-grid mt-10">
        {items.map(({ icon: Icon, badge, accent, title, desc }) => (
          <div
            key={title}
            className="service-tile group"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-subtle text-brown transition-colors group-hover:bg-brown group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${accent}`}>
                  <T k={badge} />
                </span>
              </div>
              <h2 className="mt-4 text-base font-extrabold text-brown sm:text-lg">
                <T k={title} />
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                <T k={desc} />
              </p>
            </div>
            <Link
              href="/about#download"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-brown transition-colors group-hover:text-brown"
            >
              <T k="Open in Aditya Media App" /> <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-subtle p-6 sm:p-8">
        <div>
          <h2 className="text-lg font-extrabold text-brown sm:text-xl">
            <T k="Ready to explore Aditya Media?" />
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <T k="Install the official Android app to access all services in Odia, English, and Hindi." />
          </p>
        </div>
        <Link
          href="/about#download"
          className="inline-flex items-center gap-2 rounded-full bg-brown px-6 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber"
        >
          <T k="Get the App" /> <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
