'use client';
import { useEffect, useState } from 'react';

export default function WebsiteSplash() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('am_splash_seen') === '1') return;
      sessionStorage.setItem('am_splash_seen', '1');
    } catch {
      // Proceed if sessionStorage is unavailable.
    }
    setVisible(true);
    const fadeTimer = setTimeout(() => setFading(true), 650);
    const hideTimer = setTimeout(() => setVisible(false), 1050);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white p-1.5 shadow-lg ring-1 ring-[#DCEEFF]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand-logo.jpeg"
            alt="Aditya Media"
            className="h-full w-full rounded-full object-cover"
          />
        </div>
      </div>
      <p className="mt-4 text-xl font-extrabold tracking-tight text-[#002970]">
        Aditya <span className="text-[#00BAF2]">Media</span>
      </p>
      <p className="mt-1 text-xs font-medium tracking-wide text-slate-500">
        ଓଡ଼ିଆ · English · हिन्दी
      </p>
      <div className="mt-5 h-1 w-32 overflow-hidden rounded-full bg-[#E8F4FD]">
        <div className="h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-[#002970] to-[#00BAF2]" />
      </div>
    </div>
  );
}
