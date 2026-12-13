'use client';

import { useState } from 'react';

type Tab = 'home' | 'shorts' | 'rasi' | 'services';

export default function AndroidPhoneMockup() {
  const [tab, setTab] = useState<Tab>('home');

  return (
    <div className="flex w-[320px] flex-col rounded-[2.6rem] border-[8px] border-[#1A233A] bg-white p-3.5 shadow-2xl sm:w-[340px]">
      {/* Phone Speaker / Camera Notch */}
      <div className="mx-auto mb-3 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-slate-300" />
        <span className="h-1.5 w-16 rounded-full bg-slate-200" />
      </div>

      {/* App Top Bar */}
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#002970] to-[#0055B8] px-4 py-3 text-white">
        <div>
          <p className="text-[11px] font-medium text-sky-200">Welcome to</p>
          <p className="text-sm font-extrabold tracking-tight">Aditya Media</p>
        </div>
        <span className="rounded-full bg-[#00BAF2] px-2.5 py-0.5 text-[10px] font-bold">
          LIVE
        </span>
      </div>

      {/* Interactive Screen Body */}
      <div className="mt-3 flex min-h-[380px] flex-1 flex-col justify-between">
        {tab === 'home' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#DCEEFF] bg-[#F5FAFF] p-3.5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Audition Open
                </span>
                <span className="text-[11px] font-bold text-[#00BAF2]">2026</span>
              </div>
              <p className="mt-2 text-sm font-bold text-[#002970]">
                Lead Actor &amp; Stage Call
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Cuttack &amp; Bhubaneswar · Apply Now
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#002970]">Kalyan Bima</p>
                  <p className="text-[10px] text-slate-500">Up to ₹10 Lakh Cover</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                  Active
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#002970]">Dainika Quiz</p>
                  <p className="text-[10px] text-slate-500">100% Free · Win Streak</p>
                </div>
                <span className="text-[11px] font-bold text-[#00BAF2]">Play →</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#DCEEFF] bg-[#F0F7FF] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0082B8]">
                Daily Streak
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#002970]">
                +9 Points Auto-Claimed Today
              </p>
            </div>
          </div>
        )}

        {tab === 'shorts' && (
          <div className="space-y-3">
            <div className="flex h-44 flex-col justify-between rounded-2xl bg-gradient-to-br from-[#002970] to-[#0055B8] p-4 text-white">
              <span className="self-start rounded-full bg-[#00BAF2] px-2.5 py-0.5 text-[10px] font-bold">
                Jatra Shorts
              </span>
              <div>
                <p className="text-sm font-bold">Kalinga Gananatya Highlight</p>
                <p className="mt-0.5 text-[11px] text-sky-200">Tap to watch in HD</p>
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <p className="text-xs font-bold text-[#002970]">
                Sambalpuri Song · Mann Karuchhe
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                1.2K views · Aditya Entertainment
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <p className="text-xs font-bold text-[#002970]">
                Cuttack Stage Workshop
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                840 views · Official Studio
              </p>
            </div>
          </div>
        )}

        {tab === 'rasi' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#DCEEFF] bg-[#F5FAFF] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00BAF2]">
                Daily Rashifala
              </p>
              <p className="mt-1 text-sm font-bold text-[#002970]">
                Mesha · Vrishabha · Mithuna
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                Sunrise 05:54 AM · Sunset 05:48 PM
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {['Mesha', 'Vrishabha', 'Mithuna', 'Karkata'].map((r) => (
                <div
                  key={r}
                  className="rounded-xl border border-slate-100 bg-white p-3 text-center shadow-xs"
                >
                  <p className="text-xs font-bold text-[#002970]">{r}</p>
                  <p className="mt-0.5 text-[10px] text-emerald-600">Lucky Day</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'services' && (
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { title: 'Dainika Quiz', sub: 'Free Leaderboard' },
              { title: 'Jatra Events', sub: 'Stage Calendar' },
              { title: 'Greeting Card', sub: 'Festival Studio' },
              { title: 'Kalyan Bima', sub: '₹10L Insurance' },
              { title: 'Puraskara', sub: 'Wallet & Refer' },
              { title: 'Plus Plan', sub: 'Verified Badge' },
            ].map((s) => (
              <div
                key={s.title}
                className="rounded-xl border border-[#DCEEFF] bg-[#F8FBFF] p-3"
              >
                <p className="text-xs font-bold text-[#002970]">{s.title}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{s.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Interactive Bottom Navbar */}
        <div className="mt-4 flex items-center justify-around rounded-full border border-[#DCEEFF] bg-[#F0F7FF] p-1.5 text-[10px] font-bold text-[#002970]">
          {(
            [
              ['home', 'Home'],
              ['shorts', 'Shorts'],
              ['rasi', 'Rasi'],
              ['services', 'Services'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-full px-3 py-1 transition-all ${
                tab === key
                  ? 'bg-[#00BAF2] text-white shadow-sm'
                  : 'text-[#002970] hover:bg-white/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
