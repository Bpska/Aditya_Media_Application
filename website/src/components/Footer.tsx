import Link from 'next/link';
import BrandLogo from './BrandLogo';
import { PUBLIC_API } from '@/lib/api';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-brown/15 bg-brown text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <BrandLogo light size="lg" />
          <p className="mt-4 max-w-md text-sm leading-relaxed text-amber-100/80">
            Odisha&apos;s trusted regional news, Jatra shorts, village directory, daily Panchang, and artist welfare platform in Odia, English, and Hindi.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm text-amber-100/85">
            <li><Link href="/" className="hover:text-white">Latest News</Link></li>
            <li><Link href="/shorts" className="hover:text-white">Jatra Shorts</Link></li>
            <li><Link href="/villages" className="hover:text-white">Village Directory</Link></li>
            <li><Link href="/astrology" className="hover:text-white">Daily Rasi Phal</Link></li>
            <li><Link href="/events" className="hover:text-white">Jatra Events</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber">Company &amp; Legal</h3>
          <ul className="mt-3 space-y-2 text-sm text-amber-100/85">
            <li><Link href="/about" className="hover:text-white">About Aditya Media</Link></li>
            <li><a href={`${PUBLIC_API}/legal/privacy`} target="_blank" rel="noreferrer" className="hover:text-white">Privacy Policy</a></li>
            <li><a href={`${PUBLIC_API}/legal/terms`} target="_blank" rel="noreferrer" className="hover:text-white">Terms of Service</a></li>
            <li><a href={`${PUBLIC_API}/legal/delete-account`} target="_blank" rel="noreferrer" className="hover:text-white">Account Deletion</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-amber-100/70 sm:px-6">
          <span>© {new Date().getFullYear()} Aditya Food &amp; Media · Bhubaneswar, Odisha</span>
          <span>Engineered by Logisaar Technology Pvt Ltd</span>
        </div>
      </div>
    </footer>
  );
}
