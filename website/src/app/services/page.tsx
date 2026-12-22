import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Clapperboard,
  Gift,
  HelpCircle,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Services — Aditya Media',
  description:
    'Explore Acting Auditions, Medical & Doctor Consultancy, Kalyan Bima Insurance, Daily Quiz, Greeting Card Studio, Rewards Wallet, Subscriptions, Videos, and Daily Rasi Phal on Aditya Media.',
};

const SERVICES = [
  {
    icon: Stethoscope,
    badge: 'Health & Care',
    accent: 'bg-emerald-50 text-emerald-700',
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
    icon: ShieldCheck,
    badge: 'Welfare',
    accent: 'bg-cyan-50 text-cyan-700',
    title: 'Kalyan Bima Insurance',
    desc: 'Accident and family coverage up to ₹10 Lakh for artists and crew, with an instant digital policy card inside the app.',
  },
  {
    icon: HelpCircle,
    badge: 'Free Daily',
    accent: 'bg-amber-50 text-amber-700',
    title: 'Daily Quiz & Leaderboard',
    desc: '100% free daily trivia quiz on Odisha cinema, Jatra, and culture with points and live community leaderboard rankings.',
  },
  {
    icon: ImageIcon,
    badge: 'Festival Studio',
    accent: 'bg-purple-50 text-purple-700',
    title: 'Greeting Card Studio',
    desc: 'Personalize and share Rath Yatra and Odisha festival posters published directly from our official studio.',
  },
  {
    icon: Gift,
    badge: 'Puraskara',
    accent: 'bg-rose-50 text-rose-700',
    title: 'Rewards Wallet, Streak & Refer',
    desc: 'Earn daily login streak points, unlock Puraskara rewards, and invite friends with your personal referral code.',
  },
  {
    icon: BadgeCheck,
    badge: 'Membership',
    accent: 'bg-indigo-50 text-indigo-700',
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
    accent: 'bg-orange-50 text-orange-700',
    title: 'Daily Rasi Phal & Panchang',
    desc: 'Daily Odia, English & Hindi horoscope across all 12 Rasi signs alongside Bhubaneswar sunrise, sunset, and Panchang timings.',
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Upgraded Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#001A4D] via-[#002970] to-[#0077C2] p-6 text-white shadow-lg sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#00BAF2]" />
            <T k="Aditya Media Ecosystem" />
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
            <T k="All Platform Services" />
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-sky-100/90 sm:text-base">
            <T k="Every feature of the Aditya Media Android application in one place — from Medical Consultancy and Acting Auditions to daily quizzes, Rasi Phal, and Puraskara rewards." />
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/about#download"
              className="inline-flex items-center gap-2 rounded-full bg-[#00BAF2] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#009FD4]"
            >
              <T k="Download Android App" /> <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/videos"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              <T k="Video Gallery" />
            </Link>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map(({ icon: Icon, badge, accent, title, desc }) => (
          <div
            key={title}
            className="group flex flex-col justify-between rounded-2xl border border-[#DCEEFF] bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-[#00BAF2] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8F6FF] text-[#002970] transition-colors group-hover:bg-[#002970] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${accent}`}>
                  <T k={badge} />
                </span>
              </div>
              <h2 className="mt-4 text-base font-extrabold text-[#002970] sm:text-lg">
                <T k={title} />
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                <T k={desc} />
              </p>
            </div>
            <Link
              href="/about#download"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0082B8] transition-colors group-hover:text-[#002970]"
            >
              <T k="Open in Aditya Media App" /> <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <div>
          <h2 className="text-lg font-extrabold text-[#002970] sm:text-xl">
            <T k="Ready to explore Aditya Media?" />
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <T k="Install the official Android app to access all services in Odia, English, and Hindi." />
          </p>
        </div>
        <Link
          href="/about#download"
          className="inline-flex items-center gap-2 rounded-full bg-[#002970] px-6 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#00BAF2]"
        >
          <T k="Get the App" /> <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
