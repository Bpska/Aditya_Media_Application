'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Smartphone, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/videos', label: 'Video Gallery' },
  { href: '/events', label: 'Events' },
  { href: '/about', label: 'About & App' },
  { href: '/terms', label: 'Terms' },
];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState('');

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    );
  }, []);

  return (
    <header className="sticky top-0 z-40">
      {/* Top Paytm Light Sky Utility Bar */}
      <div className="border-b border-[#D2EBFF] bg-[#E8F6FF] text-[11px] text-[#002970]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#002970]">Bhubaneswar, Odisha</span>
            <span className="hidden text-[#002970]/40 sm:inline">•</span>
            <span className="hidden text-slate-600 sm:inline">{todayLabel}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-slate-600 sm:inline">ଓଡ଼ିଆ · English · हिन्दी</span>
            <Link
              href="/about#download"
              className="inline-flex items-center gap-1 font-bold text-[#009FD4] hover:text-[#002970]"
            >
              <Smartphone className="h-3 w-3" /> Android App
            </Link>
          </div>
        </div>
      </div>

      {/* Main Liquid Glass Navigation Bar */}
      <div className="liquid-nav">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {LINKS.map(({ href, label }) => {
              const active = href === '/' ? path === '/' : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`relative rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#00BAF2] text-white shadow-xs'
                      : 'text-[#002970] hover:bg-[#E8F6FF] hover:text-[#00BAF2]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/about#download"
              className="hidden items-center gap-1.5 rounded-full bg-[#002970] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#00BAF2] sm:inline-flex"
            >
              Get Android App
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-brown md:hidden"
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="border-t border-line bg-white px-4 py-3 md:hidden" aria-label="Mobile navigation">
            <div className="grid gap-1">
              {LINKS.map(({ href, label }) => {
                const active = href === '/' ? path === '/' : path.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active ? 'bg-[#002E9E] text-white' : 'text-ink hover:bg-[#EAF4FF]'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
