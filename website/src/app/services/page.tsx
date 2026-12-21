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
  Stethoscope,
  Sun,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Services — Aditya Media',
  description:
    'Explore Acting Auditions, Kalyan Bima Insurance, Daily Quiz, Greeting Card Studio, Rewards Wallet, Subscriptions, Jatra Shorts, and Daily Rasi Phal on Aditya Media.',
};

const SERVICES = [
  {
    icon: Stethoscope,
    title: 'Medical & Doctor Consultancy',
    desc: 'Read verified medical & wellness updates for free; subscribed members get direct doctor consultancy in the app.',
  },
  {
    icon: Clapperboard,
    title: 'Acting Auditions',
    desc: 'Browse verified film and stage calls across Odisha and submit applications directly in the app when open.',
  },
  {
    icon: ShieldCheck,
    title: 'Kalyan Bima Insurance',
    desc: 'Accident and family coverage up to ₹10 Lakh for artists and crew, with a digital policy card inside the app.',
  },
  {
    icon: HelpCircle,
    title: 'Daily Quiz & Leaderboard',
    desc: '100% free daily trivia quiz on Odisha cinema, Jatra, and culture with live community leaderboard rankings.',
  },
  {
    icon: ImageIcon,
    title: 'Greeting Card Studio',
    desc: 'Personalize and share Rath Yatra and festival posters published from our official studio.',
  },
  {
    icon: Gift,
    title: 'Rewards Wallet, Streak & Refer',
    desc: 'Earn daily login streak points, unlock cashback rewards, and invite friends with your referral code.',
  },
  {
    icon: BadgeCheck,
    title: 'Subscriptions & Plus',
    desc: 'Unlock membership benefits, ad-free reading, and a verified member badge on your profile.',
  },
  {
    icon: Award,
    title: 'Community & Jatra Shorts',
    desc: 'Follow verified Jatra troupes, watch short stage highlights, and read official studio announcements.',
  },
  {
    icon: Sun,
    title: 'Daily Rasi Phal & Panchang',
    desc: 'Daily Odia horoscope across all 12 Rasi signs alongside Bhubaneswar sunrise, sunset, and Panchang timings.',
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#00BAF2]">
          <T k="Aditya Media Ecosystem" />
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#002970] sm:text-4xl">
          <T k="All Platform Services" />
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
          <T k="Every feature of the Aditya Media Android application in one place — from artist auditions and Kalyan Bima protection to daily quizzes, Rasi Phal, and community rewards." />
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex flex-col justify-between rounded-2xl border border-[#DCEEFF] bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#00BAF2] hover:shadow-md"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F6FF] text-[#002970]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#002970]"><T k={title} /></h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                <T k={desc} />
              </p>
            </div>
            <Link
              href="/about#download"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0082B8] transition-colors hover:text-[#002970]"
            >
              <T k="Use in Android App" /> <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
