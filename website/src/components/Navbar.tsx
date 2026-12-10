'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Calendar, Clapperboard, Info, MapPin, Menu, Newspaper, Sparkles, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

const LINKS = [
  { href: '/', label: 'News', icon: Newspaper },
  { href: '/shorts', label: 'Jatra Shorts', icon: Clapperboard },
  { href: '/villages', label: 'Villages', icon: MapPin },
  { href: '/astrology', label: 'Rasi Phal', icon: Sparkles },
  { href: '/events', label: 'Events', icon: Calendar },
  { href: '/about', label: 'About & App', icon: Info },
];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="liquid-nav sticky top-0 z-40">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <BrandLogo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? path === '/' : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brown text-white'
                    : 'text-muted hover:bg-amber-50 hover:text-brown'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/about#download"
            className="hidden rounded-md bg-amber px-3.5 py-2 text-xs font-semibold text-brown transition-colors hover:bg-amber-hover hover:text-white sm:inline-flex"
          >
            Get Android App
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-md border border-line bg-white text-brown md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-line bg-cream px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <div className="grid gap-1">
            {LINKS.map(({ href, label, icon: Icon }) => {
              const active = href === '/' ? path === '/' : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-brown text-white' : 'text-ink hover:bg-amber-50'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
