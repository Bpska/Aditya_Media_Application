'use client';

import { useEffect, useState } from 'react';

const SCREENS = [
  {
    key: 'rasi',
    label: 'Rasi',
    src: '/app-screens/rasi.jpg',
    alt: 'Aditya Media Android App — Daily Horoscope and Panchang screen',
  },
  {
    key: 'community',
    label: 'Community',
    src: '/app-screens/community.jpg',
    alt: 'Aditya Media Android App — Community feed with Auditions and Jatra Shorts',
  },
  {
    key: 'services',
    label: 'Services',
    src: '/app-screens/services.jpg',
    alt: 'Aditya Media Android App — Services, Daily Quiz, Kalyan Bima and Puraskara',
  },
] as const;

export default function AndroidPhoneMockup() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SCREENS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex w-full flex-col items-center">
      <div className="w-full max-w-[340px] rounded-[3rem] border-[10px] border-[#0F172A] bg-[#0F172A] shadow-2xl ring-1 ring-slate-900/15 sm:max-w-[380px]">
        <div className="relative aspect-[460/1024] w-full overflow-hidden rounded-[2.2rem] bg-white">
          {/* Realistic punch-hole front camera */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-2.5 z-10 h-3 w-3 -translate-x-1/2 rounded-full bg-[#0F172A] ring-2 ring-slate-800/40"
          />

          {SCREENS.map((screen, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={screen.key}
              src={screen.src}
              alt={screen.alt}
              className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
                i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Screen Switcher Pills */}
      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#DCEEFF] bg-white p-1.5 shadow-sm">
        {SCREENS.map((screen, i) => (
          <button
            key={screen.key}
            type="button"
            onClick={() => setIndex(i)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              i === index
                ? 'bg-[#00BAF2] text-white shadow-xs'
                : 'text-[#002970] hover:bg-[#E8F6FF]'
            }`}
          >
            {screen.label}
          </button>
        ))}
      </div>
    </div>
  );
}
