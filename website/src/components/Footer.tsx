'use client';
import T from '@/components/T';
import Link from 'next/link';
import { Mail, MapPin, Phone, ShieldCheck, Smartphone } from 'lucide-react';
import BrandLogo from './BrandLogo';
import LegalLink from './LegalLink';
import { useSiteLang } from './LanguageProvider';

const PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_PLAY_STORE_URL ||
  'https://play.google.com/store/apps/details?id=com.logisaar.adityamedia.aditya_media';

export function PlayStoreBadge({ className = '' }: { className?: string }) {
  return (
    <a
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noreferrer"
      className={`group inline-flex items-center gap-3 rounded-xl border border-[#002970]/15 bg-[#002970] px-4 py-2.5 text-left text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#001F54] ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-7 w-7 shrink-0"
      >
        <path
          fill="#00BAF2"
          d="M3.6 2.2c-.4.4-.6 1-.6 1.8v16c0 .8.2 1.4.6 1.8l.1.1L13.1 12.5v-.2L3.7 2.1l-.1.1z"
        />
        <path
          fill="#FFC107"
          d="M16.2 15.6l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.7 2.1-.1-.1z"
        />
        <path
          fill="#FF5252"
          d="M16.3 15.5L13.1 12.3 3.6 21.8c.4.4 1.1.5 1.9.1l10.8-6.4z"
        />
        <path
          fill="#00E676"
          d="M16.3 9.3L5.5 2.9C4.7 2.4 4 2.5 3.6 2.9l9.5 9.5 3.2-3.1z"
        />
      </svg>
      <span className="leading-tight">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-sky-200">
          <T k="GET IT ON" />
        </span>
        <span className="block text-sm font-bold tracking-tight text-white">
          Google Play
        </span>
      </span>
    </a>
  );
}

export default function Footer() {
  const { t } = useSiteLang();
  return (
    <footer className="mt-16 border-t border-[#E2EEF8] bg-white text-slate-700">
      {/* Paytm Light Sky App Download Strip */}
      <div className="border-b border-[#D2EBFF] bg-[#E8F6FF]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#00BAF2] shadow-xs ring-1 ring-[#CBE9FF]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#002970] sm:text-base">
                {t('Download the Aditya Media Android App')}
              </p>
              <p className="text-xs text-slate-600">
                <T k="Live auditions, Odia audio news, daily Rasi Phal, Kalyan Bima & Puraskara rewards." />
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PlayStoreBadge />
            <Link
              href="/about#download"
              className="inline-flex items-center rounded-xl border border-[#002970]/15 bg-white px-4 py-2.5 text-xs font-bold text-[#002970] transition-colors hover:border-[#00BAF2] hover:text-[#00BAF2]"
            >
              <T k="App Features →" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Clean White 4-Column Paytm Footer */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <BrandLogo size="lg" />
          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            <T k="Odisha's digital media, Jatra & cultural entertainment ecosystem — delivering verified regional journalism, acting opportunities, daily Vedic Panchang, and artist welfare in Odia, English, and Hindi." />
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D2EBFF] bg-[#E8F6FF] px-3 py-1.5 text-xs font-semibold text-[#002970]">
            <ShieldCheck className="h-4 w-4 text-[#00BAF2]" />
            {t('DPDP Act 2023 Compliant Platform')}
          </div>
        </div>

        <div className="md:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#002970]">
            {t('Explore')}
          </h3>
          <ul className="mt-3.5 space-y-2.5 text-sm text-slate-600">
            <li><Link href="/" className="transition-colors hover:text-[#00BAF2]">{t('Home')}</Link></li>
            <li><Link href="/services" className="transition-colors hover:text-[#00BAF2]">{t('Services')}</Link></li>
            <li><Link href="/videos" className="transition-colors hover:text-[#00BAF2]">{t('Video Gallery')}</Link></li>
            <li><Link href="/blog" className="transition-colors hover:text-[#00BAF2]">{t('Blog')}</Link></li>
            <li><Link href="/about#download" className="transition-colors hover:text-[#00BAF2]">{t('Android App')}</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#002970]">
            {t('App Services & Legal')}
          </h3>
          <ul className="mt-3.5 space-y-2.5 text-sm text-slate-600">
            <li><Link href="/about" className="transition-colors hover:text-[#00BAF2]"><T k="About Aditya Media" /></Link></li>
            <li><Link href="/about#download" className="transition-colors hover:text-[#00BAF2]"><T k="Acting Auditions & Calls" /></Link></li>
            <li><Link href="/about#download" className="transition-colors hover:text-[#00BAF2]"><T k="Jatra Kalyan Bima Welfare" /></Link></li>
            <li><Link href="/privacy" className="transition-colors hover:text-[#00BAF2]"><T k="Privacy Policy (DPDP)" /></Link></li>
            <li><Link href="/terms" className="transition-colors hover:text-[#00BAF2]"><T k="Terms & Conditions" /></Link></li>
            <li><LegalLink page="delete-account" className="transition-colors hover:text-[#00BAF2]"><T k="Account & Data Deletion" /></LegalLink></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#002970]">
            {t('Newsroom & Contact')}
          </h3>
          <ul className="mt-3.5 space-y-3 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00BAF2]" />
              <span><T k="Aditya Media, Bhubaneswar, Khordha, Odisha — 751001" /></span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#00BAF2]" />
              <a href="mailto:contact@adityamedia.in" className="hover:text-[#002970]">
                contact@adityamedia.in
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#00BAF2]" />
              <span className="font-semibold text-[#002970]"><T k="24/7 Support · WhatsApp & Email Desk" /></span>
            </li>
            <li className="text-xs font-semibold text-slate-500">
              GSTIN: <span className="font-mono text-[#002970]">21AANCR5316E1ZN</span>
            </li>
          </ul>
          {/* Original Social Media SVG Icons */}
          <div className="mt-4 flex items-center gap-2.5">
            <a
              href="https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2EEF8] bg-[#F5F9FE] text-[#FF0000] transition-colors hover:border-[#FF0000]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
              </svg>
            </a>
            <a
              href="https://wa.me/919439437275"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2EEF8] bg-[#F5F9FE] text-[#25D366] transition-colors hover:border-[#25D366]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.4A10 10 0 1 0 12 2Zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.8-.7-3.1-1.4-5.1-4.6-5.3-4.8-.2-.2-1.3-1.7-1.3-3.2 0-1.5.8-2.3 1.1-2.6.3-.3.6-.4.8-.4h.6c.2 0 .5 0 .7.6.2.6.8 2 .9 2.2.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.2.2-.4.4-.5.6-.2.2-.3.4-.1.7.2.4.9 1.5 1.9 2.4 1.3 1.2 2.4 1.5 2.8 1.7.4.2.6.1.8-.1.2-.2.9-1 1.1-1.4.2-.4.5-.3.8-.2.3.1 2 .9 2.3 1.1.3.2.6.3.7.4.1.2.1.8-.1 1.5Z" />
              </svg>
            </a>
            <a
              href="https://www.facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2EEF8] bg-[#F5F9FE] text-[#1877F2] transition-colors hover:border-[#1877F2]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M22 12a10 10 0 1 0-11.6 9.9v-7h-2.3V12h2.3V9.8c0-2.3 1.4-3.6 3.5-3.6 1 0 2 .2 2 .2v2.2h-1.1c-1.1 0-1.5.7-1.5 1.4V12h2.6l-.4 2.9h-2.2v7A10 10 0 0 0 22 12Z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2EEF8] bg-[#F5F9FE] text-[#E4405F] transition-colors hover:border-[#E4405F]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.8 1.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Paytm Signature Dual-Color Bottom Bar */}
      <div className="bg-[#002970] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-xs text-sky-100/90 sm:px-6">
          <span>
            © {new Date().getFullYear()}{' '}<T k="Aditya Media. All rights reserved. · ଓଡ଼ିଆ · English · हिन्दी" />
          </span>
          <span><T k="Engineered by Logisaar Technology Pvt Ltd" /></span>
        </div>
        <div className="h-1.5 w-full bg-[#00BAF2]" />
      </div>
    </footer>
  );
}

