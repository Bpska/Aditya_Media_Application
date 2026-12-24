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

export default function AndroidPhoneMockup({ logoUrl }: { logoUrl?: string }) {
  const [tab, setTab] = useState<Tab>('home');
  const brandSrc = logoUrl?.trim() || '/brand-logo.jpeg';

  return (
    <div className="mx-auto w-[248px] sm:w-[264px]">
      {/* Realistic Flagship Android Frame (9:19.5 tall ratio + side hardware buttons) */}
      <div className="relative">
        {/* Right-side Volume Rocker & Power Button */}
        <span
          aria-hidden
          className="absolute -right-[3px] top-[92px] h-11 w-[3px] rounded-r-sm bg-slate-700"
        />
        <span
          aria-hidden
          className="absolute -right-[3px] top-[148px] h-8 w-[3px] rounded-r-sm bg-slate-700"
        />

        <div className="relative flex aspect-[9/19.2] flex-col overflow-hidden rounded-[2.35rem] border-[6px] border-[#111827] bg-page shadow-[0_24px_60px_rgba(15,23,42,0.28)] ring-1 ring-white/25">
          {/* Top Earpiece Speaker Slit */}
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[3px] z-20 h-[2.5px] w-10 -translate-x-1/2 rounded-full bg-slate-800/80"
          />

          {/* Android Status Bar + Small Punch-Hole Camera */}
          <div className="flex items-center justify-between bg-page px-4 pb-1.5 pt-2.5 text-[9.5px] font-bold text-[#0F172A]">
            <span>9:41</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#0F172A] ring-2 ring-slate-900/20" />
            <span className="flex items-center gap-1">
              <span className="text-[8.5px] tracking-tight">5G</span>
              <span className="inline-flex h-2 w-3.5 items-center rounded-[2px] border border-[#0F172A] p-[1px]">
                <span className="h-full w-4/5 rounded-[1px] bg-brown" />
              </span>
            </span>
          </div>

          {/* Live App Screen Content */}
          <div className="flex-1 overflow-hidden bg-page px-3 pb-2 pt-1">
          {tab === 'home' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={brandSrc}
                    alt="Aditya Media"
                    className="h-7 w-7 rounded-full border border-amber/40 bg-white object-cover"
                  />
                  <div>
                    <p className="text-[11px] font-extrabold leading-tight text-brown">
                      Aditya Media
                    </p>
                    <p className="text-[9px] text-slate-500">Bhubaneswar, Odisha</p>
                  </div>
                </div>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-brown shadow-xs">
                  <Bell className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-brown via-[#0B46A8] to-amber p-3.5 text-white shadow-sm">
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
                    className="flex flex-col items-center gap-1 rounded-lg py-1 hover:bg-subtle"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-subtle text-brown">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[9px] font-bold text-brown">{label}</span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-white p-3 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber">
                  <T k="Featured Services" />
                </p>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center gap-2.5 rounded-lg bg-page p-2">
                    <Clapperboard className="h-4 w-4 shrink-0 text-brown" />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-brown">Acting Auditions 2026</p>
                      <p className="text-[9px] text-slate-500">Bhubaneswar &amp; Cuttack</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-lg bg-page p-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-brown" />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-brown">Ama Sarira Health</p>
                      <p className="text-[9px] text-slate-500">Doctor &amp; wellness guides</p>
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
                  <p className="text-xs font-extrabold text-brown">Daily Horoscope</p>
                  <p className="text-[9px] text-slate-500">Odia · English · Hindi</p>
                </div>
                <span className="rounded-full bg-brown px-2.5 py-1 text-[9px] font-bold text-white">
                  Share
                </span>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#2B5AC2] to-[#0A3285] p-3.5 text-white shadow-sm">
                <p className="text-[9px] font-bold tracking-wider text-sky-100">YOUR SIGN</p>
                <p className="text-sm font-extrabold">Simha (Leo)</p>
                <p className="mt-2 text-[10px] leading-relaxed text-sky-50">
                  A positive day for creative work, family harmony, and steady progress toward your goals.
                </p>
                <div className="mt-3 rounded-xl bg-white py-1.5 text-center text-[10px] font-extrabold text-[#0A3285]">
                  Set as My Rasi
                </div>
              </div>
              <div className="rounded-2xl bg-white p-3 shadow-xs">
                <p className="text-xs font-extrabold text-brown">Panchang</p>
                <p className="text-[9px] text-slate-500">Bhubaneswar, Odisha</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] font-semibold text-slate-700">
                  <span className="rounded-lg bg-page px-2 py-1">Sunrise: 06:13</span>
                  <span className="rounded-lg bg-page px-2 py-1">Sunset: 17:08</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'services' && (
            <div className="space-y-2.5">
              <div className="rounded-full bg-white px-3.5 py-2 shadow-xs">
                <p className="text-xs font-extrabold text-brown">Services</p>
                <p className="text-[9px] text-slate-500">Rewards, health &amp; artist tools</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-r from-brown to-[#0055A4] p-3 text-white">
                <p className="text-[11px] font-extrabold">Daily Streak · 23 Pts</p>
                <p className="mt-0.5 text-[9px] text-sky-100">Collect daily points &amp; claim rewards</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { icon: HelpCircle, title: 'Daily Quiz' },
                  { icon: Sparkles, title: 'Greeting Studio' },
                  { icon: Stethoscope, title: 'Ama Sarira' },
                  { icon: Gift, title: 'Puraskara' },
                ].map(({ icon: Icon, title }) => (
                  <div key={title} className="rounded-xl bg-white p-2.5 shadow-xs">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-subtle text-amber">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <p className="mt-2 text-[10px] font-bold text-brown">{title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

          {/* Floating Liquid Glass Pill Bottom Dock + Android Gesture Bar */}
          <div className="bg-page px-2.5 pb-2 pt-1">
            <div className="liquid-glass rounded-full px-1.5 py-1">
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
                      className={`flex flex-col items-center gap-0.5 rounded-full py-1 text-[9.5px] font-bold transition ${
                        active
                          ? 'bg-white text-brown shadow-xs ring-1 ring-line/60'
                          : 'text-slate-500 hover:text-brown'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Android Gesture Navigation Pill */}
            <div className="mt-2 flex justify-center">
              <span className="h-[3.5px] w-20 rounded-full bg-slate-900/35" />
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[11px] font-semibold text-slate-500">
        <T k="Tap tabs inside the phone to preview the app" />
      </p>
    </div>
  );
}
