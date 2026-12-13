'use client';
import { useState } from 'react';
import { ExternalLink, Play, Tv, MessageCircle } from 'lucide-react';

export type GalleryVideo = {
  id: string;
  category: string;
  duration: string;
  author: string;
  date: string;
  title: string;
  subtitle: string;
  url: string;
  youtubeId?: string;
};

const CATEGORIES = [
  { key: 'All', label: 'ସବୁ (All)' },
  { key: 'Comedy & Entertainment', label: 'Comedy & Entertainment' },
  { key: 'Food', label: 'Food' },
  { key: 'Film & Television', label: 'Film & Television' },
  { key: 'Music', label: 'Music' },
  { key: 'Interviews', label: 'Interviews' },
  { key: 'Events', label: 'Events' },
];

export default function VideoGalleryClient({ videos }: { videos: GalleryVideo[] }) {
  const [selected, setSelected] = useState('All');

  const filtered =
    selected === 'All'
      ? videos
      : videos.filter((v) => v.category === selected);

  return (
    <div>
      {/* Mobile-friendly horizontal scrollable category pills */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((c) => {
          const active = selected === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelected(c.key)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#00BAF2] text-white shadow-xs'
                  : 'border border-[#E2EEF8] bg-white text-[#002970] hover:border-[#00BAF2]'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2EEF8] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#002970]">
            No videos in this category yet.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <article key={v.id} className="editorial-card flex flex-col overflow-hidden">
              <a
                href={v.url}
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-video w-full overflow-hidden bg-[#E8F6FF]"
              >
                {v.youtubeId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`}
                    alt={v.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#002970] to-[#00BAF2] text-white">
                    <Tv className="h-10 w-10" />
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-[#002970]/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {v.category}
                </span>
                <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  {v.duration}
                </span>
                <div className="absolute inset-0 grid place-items-center bg-black/10 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-[#00BAF2] text-white shadow-lg">
                    <Play className="ml-0.5 h-5 w-5 fill-white" />
                  </span>
                </div>
              </a>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-[#002970]">{v.author}</span>
                    <span>{v.date}</span>
                  </div>
                  <h2 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-ink">
                    {v.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">{v.subtitle}</p>
                </div>

                <div className="mt-4 border-t border-[#E2EEF8] pt-3">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002970] transition-colors hover:text-[#00BAF2]"
                  >
                    ଭିଡିଓ ଦେଖନ୍ତୁ (Watch Video) <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Official YouTube Channel & WhatsApp Connect Banner */}
      <section className="mt-10 rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#002970] shadow-2xs">
              <Tv className="h-4 w-4 text-red-600" /> Official Channel Showcase
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-[#002970] sm:text-2xl">
              Enjoying Our Comedy &amp; Entertainment?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Discover full-length episodes, exclusive bloopers, comedic sketches, Sambalpuri music, and cultural releases on our official YouTube channel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#002970] px-5 py-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#00BAF2]"
            >
              <Tv className="h-4 w-4" /> Watch Full Content on YouTube
            </a>
            <a
              href="https://wa.me/919439437275?text=%E0%AC%A8%E0%AC%AE%E0%AC%B8%E0%AD%8D%E0%AC%95%E0%AC%BE%E0%AC%B0%20%E0%AC%86%E0%AC%A6%E0%AC%BF%E0%AC%A4%E0%AD%8D%E0%AD%9F%20%E0%AC%AB%E0%AD%81%E0%AC%A1%E0%AD%8D%E0%AC%B8%20%E0%AC%8F%E0%AC%AC%E0%AC%82%20%E0%AC%AE%E0%AC%BF%E0%AC%A1%E0%AC%BF%E0%AC%86%2C%20%E0%AC%AE%E0%AD%81%E0%AC%81%20%E0%AC%89%E0%AC%A4%E0%AD%8D%E0%AC%AA%E0%AC%BE%E0%AC%A6%20%E0%AC%8F%E0%AC%AC%E0%AC%82%20%E0%AC%B8%E0%AD%87%E0%AC%AC%E0%AC%BE%20%E0%AC%B8%E0%AC%AE%E0%AD%8D%E0%AC%AC%E0%AC%A8%E0%AD%8D%E0%AC%A7%E0%AC%B0%E0%AD%87%20%E0%AC%9C%E0%AC%BE%E0%AC%A3%E0%AC%BF%E0%AC%AC%E0%AC%BE%E0%AC%95%E0%AD%81%20%E0%AC%9A%E0%AC%BE%E0%AC%B9%E0%AD%87%E0%AC%81%E0%A5%A4"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#009865] bg-white px-5 py-3 text-xs font-bold text-[#009865] transition-colors hover:bg-[#009865] hover:text-white"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp: +91 94394 37275
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
