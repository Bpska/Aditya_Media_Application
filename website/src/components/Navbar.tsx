'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Smartphone, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useSiteLang } from './LanguageProvider';
import { SITE_LOCALE, type SiteLang } from '@/lib/i18n';

const LANGUAGES: [SiteLang, string][] = [
  ['od', 'ଓଡ଼ିଆ'],
  ['en', 'English'],
  ['hi', 'हिन्दी'],
];

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/videos', label: 'Video Gallery' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About & App' },
  { href: '/terms', label: 'Terms' },
];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState('');
  const { lang, setLang, t } = useSiteLang();

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString(SITE_LOCALE[lang], {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      }),
    );
  }, [lang]);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  return (
    <header className="sticky top-0 z-40">
      {/* Top Paytm Light Sky Utility Bar */}
      <div className="border-b border-[#D2EBFF] bg-[#E8F6FF] text-[11px] text-[#002970]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-y-1 px-4 sm:justify-between sm:px-6 sm:py-1.5">
          <div className="hidden items-center gap-3 sm:flex">
            <span className="font-bold text-[#002970]">{t('Bhubaneswar, Odisha')}</span>
            <span className="text-[#002970]/40">•</span>
            <span className="text-slate-600">{todayLabel}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              {LANGUAGES.map(([code, label], idx) => (
                <span key={code} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span>·</span>}
                  <button
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={lang === code}
                    className={`min-h-9 px-2 transition-colors hover:text-[#00BAF2] sm:min-h-0 sm:px-0 ${
                      lang === code ? 'font-bold text-[#002970] underline underline-offset-4' : ''
                    }`}
                  >
                    {label}
                  </button>
                </span>
              ))}
            </span>
            <Link
              href="/about#download"
              className="hidden items-center gap-1 font-bold text-[#009FD4] hover:text-[#002970] sm:inline-flex"
            >
              <Smartphone className="h-3 w-3" /> {t('Android App')}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Liquid Glass Navigation Bar */}
      <div className="liquid-nav">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo />

          <nav className="hidden items-center gap-1 lg:flex" aria-label={t("Main navigation")}>
            {LINKS.map(({ href, label }) => {
              const active = href === '/' ? path === '/' : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#00BAF2] text-white shadow-xs'
                      : 'text-[#002970] hover:bg-[#E8F6FF] hover:text-[#00BAF2]'
                  }`}
                >
                  {t(label)}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/about#download"
              className="hidden items-center gap-1.5 rounded-full bg-[#002970] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#00BAF2] sm:inline-flex"
            >
              {t('Get Android App')}
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-[#D2EBFF] bg-white text-[#002970] lg:hidden"
              aria-label={t("Toggle menu")}
              aria-expanded={open}
              aria-controls="mobile-navigation"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav
            id="mobile-navigation"
            className="max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain border-t border-[#D2EBFF] bg-white px-4 py-3 lg:hidden"
            aria-label={t("Mobile navigation")}
          >
            <div className="grid gap-1">
              {LINKS.map(({ href, label }) => {
                const active = href === '/' ? path === '/' : path.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active ? 'bg-[#002E9E] text-white' : 'text-[#002970] hover:bg-[#E8F6FF]'
                    }`}
                  >
                    {t(label)}
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8F6FF] pt-3 text-xs font-semibold text-[#002970]">
              <span>{t('Language:')}</span>
              <div className="flex items-center gap-2">
                {LANGUAGES.map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={lang === code}
                    onClick={() => {
                      setLang(code);
                      setOpen(false);
                    }}
                    className={`min-h-10 rounded-full px-2.5 py-1 transition-colors ${
                      lang === code
                        ? 'bg-[#00BAF2] text-white'
                        : 'bg-[#E8F6FF] text-[#002970] hover:bg-[#00BAF2] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <Link
              href="/about#download"
              onClick={() => setOpen(false)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#002970] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#00BAF2]"
            >
              <Smartphone className="h-3.5 w-3.5" /> {t('Get Android App')}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

