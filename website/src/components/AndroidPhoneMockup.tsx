'use client';
import { useState } from 'react';
import {
  Bell,
  Clapperboard,
  Gift,
  Grid,
  HelpCircle,
  Home,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
} from 'lucide-react';
import T from './T';

type Tab = 'home' | 'rasi' | 'services';

export default function AndroidPhoneMockup() {
  const [tab, setTab] = useState<Tab>('home');

  return (
    <div className="mx-auto w-full max-w-[300px] sm:max-w-[320px]">
      {/* Realistic Sleek Phone Frame */}
      <div className="relative overflow-hidden rounded-[2.4rem] border-[7px] border-[#0F172A] bg-[#F2F7FB] shadow-2xl ring-1 ring-slate-900/15">
        {/* Status Bar + Camera Punch-Hole */}
        <div className="flex items-center justify-between bg-[#EBF5FF] px-5 pb-2 pt-2.5 text-[10px] font-bold text-[#0F172A]">
          <span>9:41</span>
          <span className="h-3.5 w-3.5 rounded-full bg-[#0F172A]" />
          <span className="flex items-center gap-1">
            <span>5G</span>
            <span className="inline-block h-2 w-4 rounded-xs border border-[#0F172A] bg-emerald-500" />
          </span>
        </div>

        {/* Live App Screen Content */}
        <div className="min-h-[420px] bg-[#F2F7FB] px-3.5 pb-3 pt-2">
          {tab === 'home' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand-logo.jpeg"
                    alt="Aditya Media"
                    className="h-7 w-7 rounded-full border border-[#00BAF2]/40 bg-white object-cover"
                  />
                  <div>
                    <p className="text-[11px] font-extrabold leading-tight text-[#002970]">
                      Aditya Media
                    </p>
                    <p className="text-[9px] text-slate-500">Bhubaneswar, Odisha</p>
                  </div>
                </div>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#002970] shadow-xs">
                  <Bell className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#002970] via-[#0B46A8] to-[#00BAF2] p-3.5 text-white shadow-sm">
                <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold">
                  <T k="Official App" />
                </span>
                <p className="mt-1.5 text-sm font-extrabold leading-snug">
                  <T k="Acting Auditions & Odisha Media" />
                </p>
                <p className="mt-1 text-[10px] text-sky-100">
                  <T k="Apply directly, watch videos & earn daily streak rewards." />
                </p>
              </div>

              <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-white p-2 text-center shadow-xs">
                {[
                  { icon: Sun, label: 'Rasi', next: 'rasi' as Tab },
                  { icon: HelpCircle, label: 'Quiz', next: 'services' as Tab },
                  { icon: Gift, label: 'Rewards', next: 'services' as Tab },
                  { icon: Stethoscope, label: 'Health', next: 'services' as Tab },
                ].map(({ icon: Icon, label, next }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setTab(next)}
                    className="flex flex-col items-center gap-1 rounded-lg py-1 hover:bg-[#EAF5FF]"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#E8F6FF] text-[#002970]">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[9px] font-bold text-[#002970]">{label}</span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-white p-3 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#00BAF2]">
                  <T k="Featured Services" />
                </p>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center gap-2.5 rounded-lg bg-[#F5F9FE] p-2">
                    <Clapperboard className="h-4 w-4 shrink-0 text-[#002970]" />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-[#002970]">Acting Auditions 2026</p>
                      <p className="text-[9px] text-slate-500">Bhubaneswar &amp; Cuttack</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-lg bg-[#F5F9FE] p-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-[#002970]">Kalyan Bima Coverage</p>
                      <p className="text-[9px] text-slate-500">Digital policy card</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'rasi' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-full bg-white px-3.5 py-2 shadow-xs">
                <div>
                  <p className="text-xs font-extrabold text-[#002970]">Daily Horoscope</p>
                  <p className="text-[9px] text-slate-500">Odia · English · Hindi</p>
                </div>
                <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-[9px] font-bold text-white">
                  Share
                </span>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#2B5AC2] to-[#0A3285] p-3.5 text-white shadow-sm">
                <p className="text-[9px] font-bold tracking-wider text-sky-300">YOUR SIGN</p>
                <p className="text-sm font-extrabold">Simha (Leo)</p>
                <p className="mt-2 text-[10px] leading-relaxed text-sky-50">
                  A positive day for creative work, family harmony, and steady progress toward your goals.
                </p>
                <div className="mt-3 rounded-xl bg-white py-1.5 text-center text-[10px] font-extrabold text-[#0A3285]">
                  Set as My Rasi
                </div>
              </div>
              <div className="rounded-2xl bg-white p-3 shadow-xs">
                <p className="text-xs font-extrabold text-[#002970]">Panchang</p>
                <p className="text-[9px] text-slate-500">Bhubaneswar, Odisha</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] font-semibold text-slate-700">
                  <span className="rounded-lg bg-[#F5F9FE] px-2 py-1">Sunrise: 06:13</span>
                  <span className="rounded-lg bg-[#F5F9FE] px-2 py-1">Sunset: 17:08</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'services' && (
            <div className="space-y-2.5">
              <div className="rounded-full bg-white px-3.5 py-2 shadow-xs">
                <p className="text-xs font-extrabold text-[#002970]">Services</p>
                <p className="text-[9px] text-slate-500">Rewards, health &amp; artist tools</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-r from-[#002970] to-[#0055A4] p-3 text-white">
                <p className="text-[11px] font-extrabold">Daily Streak · 23 Pts</p>
                <p className="mt-0.5 text-[9px] text-sky-200">Collect daily points &amp; claim rewards</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { icon: HelpCircle, title: 'Daily Quiz' },
                  { icon: Sparkles, title: 'Greeting Studio' },
                  { icon: Stethoscope, title: 'Ama Sarira' },
                  { icon: Gift, title: 'Puraskara' },
                ].map(({ icon: Icon, title }) => (
                  <div key={title} className="rounded-xl bg-white p-2.5 shadow-xs">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#E8F6FF] text-[#00BAF2]">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <p className="mt-2 text-[10px] font-bold text-[#002970]">{title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Interactive Bottom Navigation Bar */}
        <div className="border-t border-[#DCEEFF] bg-white/95 px-2 py-2">
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: 'home' as Tab, label: 'Home', icon: Home },
              { id: 'rasi' as Tab, label: 'Rasi', icon: Sun },
              { id: 'services' as Tab, label: 'Services', icon: Grid },
            ].map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                    active ? 'bg-[#E8F6FF] text-[#00BAF2]' : 'text-slate-500 hover:text-[#002970]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="mt-2.5 text-center text-[11px] font-semibold text-slate-500">
        <T k="Tap tabs inside the phone to preview the app" />
      </p>
    </div>
  );
}
