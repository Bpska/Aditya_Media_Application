'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Smartphone, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useSiteLang } from './LanguageProvider';
import { SITE_LOCALE, type SiteLang } from '@/lib/i18n';
import type { WebsiteCmsLinks } from '@/lib/api';

const LANGUAGES: [SiteLang, string][] = [
  ['od', 'ଓଡ଼ିଆ'],
  ['en', 'English'],
  ['hi', 'हिन्दी'],
];

const DEFAULT_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/media', label: 'Media' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About & App' },
  { href: '/events', label: 'Events' },
  { href: '/privacy', label: 'Privacy Policy' },
];

export default function Navbar({ links, logoUrl }: { links?: WebsiteCmsLinks; logoUrl?: string }) {
  const rawLinks =
    Array.isArray(links?.navLinks) && links.navLinks.length > 0
      ? links.navLinks
      : DEFAULT_LINKS;
  const navLinks = rawLinks.some((item) => item.href === '/privacy')
    ? rawLinks
    : [...rawLinks, { href: '/privacy', label: 'Privacy Policy' }];
  const appUrl = links?.appDownloadUrl?.trim() || '/about#download';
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
      {/* Location and language settings */}
      <div className="site-utility border-b border-line text-[11px] text-brown">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-y-1 px-4 sm:justify-between sm:px-6 sm:py-1.5">
          <div className="hidden items-center gap-3 sm:flex">
            <span className="font-bold text-brown">{t('Bhubaneswar, Odisha')}</span>
            <span className="text-brown/40">•</span>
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
                    className={`min-h-9 px-2 transition-colors hover:text-amber sm:min-h-0 sm:px-0 ${
                      lang === code ? 'font-bold text-brown underline underline-offset-4' : ''
                    }`}
                  >
                    {label}
                  </button>
                </span>
              ))}
            </span>
            <Link
              href={appUrl}
              className="hidden items-center gap-1 font-bold text-amber-hover hover:text-brown sm:inline-flex"
            >
              <Smartphone className="h-3 w-3" /> {t('Android App')}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Liquid Glass Navigation Bar */}
      <div className="liquid-nav">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo logoUrl={logoUrl} />

          <nav className="nav-links hidden items-center gap-5 lg:flex" aria-label={t("Main navigation")}>
            {navLinks.map(({ href, label }) => {
              const active =
                href === '/'
                  ? path === '/'
                  : href === '/media'
                    ? path.startsWith('/media') || path.startsWith('/videos')
                    : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className="py-3 text-sm font-semibold"
                >
                  {t(label)}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {appUrl.startsWith('http') ? (
              <a
                href={appUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-1.5 rounded-lg bg-brown px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber sm:inline-flex"
              >
                <Smartphone size={16} aria-hidden /> {t('Get Android App')}
              </a>
            ) : (
              <Link
                href={appUrl}
                className="hidden items-center gap-1.5 rounded-lg bg-brown px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber sm:inline-flex"
              >
                <Smartphone size={16} aria-hidden /> {t('Get Android App')}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-brown lg:hidden"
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
            className="max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain border-t border-line bg-white px-4 py-3 lg:hidden"
            aria-label={t("Mobile navigation")}
          >
            <div className="grid gap-1">
              {navLinks.map(({ href, label }) => {
                const active = href === '/' ? path === '/' : path.startsWith(href) || (href === '/media' && path.startsWith('/videos'));
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active ? 'bg-brown text-white' : 'text-brown hover:bg-subtle'
                    }`}
                  >
                    {t(label)}
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-3 text-xs font-semibold text-brown">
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
                        ? 'bg-amber text-white'
                        : 'bg-subtle text-brown hover:bg-amber hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <Link
              href={appUrl}
              onClick={() => setOpen(false)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-brown px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-amber"
            >
              <Smartphone className="h-3.5 w-3.5" /> {t('Get Android App')}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

