'use client';
import T from '@/components/T';
import { useState } from 'react';
import { ExternalLink, Play, Tv, MessageCircle } from 'lucide-react';
import type { SiteLang } from '@/lib/i18n';
import { useSiteLang } from './LanguageProvider';

export type GalleryVideo = {
  id: string;
  category: string;
  duration: string;
  author: string;
  date: string;
  dateLabels: Record<SiteLang, string>;
  title: string;
  subtitle: string;
  url: string;
  youtubeId?: string;
};

const CATEGORIES = [
  'All',
  'Comedy & Entertainment',
  'Food',
  'Film & Television',
  'Music',
  'Interviews',
  'Events',
];

const THUMBNAIL_SIZES = ['maxresdefault', 'mqdefault'];

function VideoThumbnail({ youtubeId }: { youtubeId?: string }) {
  const [attempt, setAttempt] = useState(0);
  const size = THUMBNAIL_SIZES[attempt];

  if (!youtubeId || !size) {
    return (
      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#002970] to-[#0082B8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/aditya-logo.svg" alt="" width={56} height={56} className="rounded-full" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={size}
      ref={(img) => {
        // The initial image request can finish before React hydrates the card.
        if (img?.complete && img.naturalWidth < 320) setAttempt(attempt + 1);
      }}
      src={`https://i.ytimg.com/vi/${youtubeId}/${size}.jpg`}
      alt=""
      loading="lazy"
      className="block h-full w-full object-contain"
      onLoad={(event) => {
        if (event.currentTarget.naturalWidth < 320) setAttempt(attempt + 1);
      }}
      onError={() => setAttempt(attempt + 1)}
    />
  );
}

export default function VideoGalleryClient({ videos }: { videos: GalleryVideo[] }) {
  const { lang, t } = useSiteLang();
  const [selected, setSelected] = useState('All');

  const filtered =
    selected === 'All'
      ? videos
      : videos.filter((v) => v.category === selected);

  return (
    <div>
      {/* Mobile-friendly horizontal scrollable category pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {CATEGORIES.map((category) => {
          const active = selected === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelected(category)}
              aria-pressed={active}
              className={`min-h-10 rounded-full px-3 py-2 text-xs font-bold transition-colors sm:px-4 ${
                active
                  ? 'bg-[#00BAF2] text-white shadow-xs'
                  : 'border border-[#E2EEF8] bg-white text-[#002970] hover:border-[#00BAF2]'
              }`}
            >
              {t(category)}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2EEF8] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#002970]">
            <T k="No videos in this category yet." />
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <article key={v.id} className="editorial-card flex min-w-0 flex-col overflow-hidden">
              <a
                href={v.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t(v.youtubeId ? 'Watch Video' : 'Open YouTube channel')} · ${t(v.title)}`}
                className="group relative aspect-video w-full overflow-hidden bg-[#002970]"
              >
                <VideoThumbnail youtubeId={v.youtubeId} />
                <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full bg-[#002970]/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {t(v.category)}
                </span>
                <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  {v.duration}
                </span>
                {v.youtubeId && (
                  <div className="absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-[#00BAF2] text-white shadow-lg">
                      <Play className="ml-0.5 h-5 w-5 fill-white" />
                    </span>
                  </div>
                )}
              </a>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#002970]">{t(v.author)}</span>
                    <time dateTime={v.date}>{v.dateLabels[lang]}</time>
                  </div>
                  <h2 className="mt-2 text-base font-bold leading-snug text-ink">
                    {t(v.title)}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">{t(v.subtitle)}</p>
                </div>

                <div className="mt-4 border-t border-[#E2EEF8] pt-3">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002970] transition-colors hover:text-[#00BAF2]"
                  >
                    {t(v.youtubeId ? 'Watch Video' : 'Open YouTube channel')} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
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
              <Tv className="h-4 w-4 text-red-600" /><T k="Official Channel Showcase" />
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-[#002970] sm:text-2xl">
              <T k="Enjoying Our Comedy & Entertainment?" />
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              <T k="Discover full-length episodes, exclusive bloopers, comedic sketches, Sambalpuri music, and cultural releases on our official YouTube channel." />
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#002970] px-5 py-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#00BAF2]"
            >
              <Tv className="h-4 w-4" /><T k="Watch Full Content on YouTube" />
            </a>
            <a
              href="https://wa.me/919439437275?text=%E0%AC%A8%E0%AC%AE%E0%AC%B8%E0%AD%8D%E0%AC%95%E0%AC%BE%E0%AC%B0%20%E0%AC%86%E0%AC%A6%E0%AC%BF%E0%AC%A4%E0%AD%8D%E0%AD%9F%20%E0%AC%AB%E0%AD%81%E0%AC%A1%E0%AD%8D%E0%AC%B8%20%E0%AC%8F%E0%AC%AC%E0%AC%82%20%E0%AC%AE%E0%AC%BF%E0%AC%A1%E0%AC%BF%E0%AC%86%2C%20%E0%AC%AE%E0%AD%81%E0%AC%81%20%E0%AC%89%E0%AC%A4%E0%AD%8D%E0%AC%AA%E0%AC%BE%E0%AC%A6%20%E0%AC%8F%E0%AC%AC%E0%AC%82%20%E0%AC%B8%E0%AD%87%E0%AC%AC%E0%AC%BE%20%E0%AC%B8%E0%AC%AE%E0%AD%8D%E0%AC%AC%E0%AC%A8%E0%AD%8D%E0%AC%A7%E0%AC%B0%E0%AD%87%20%E0%AC%9C%E0%AC%BE%E0%AC%A3%E0%AC%BF%E0%AC%AC%E0%AC%BE%E0%AC%95%E0%AD%81%20%E0%AC%9A%E0%AC%BE%E0%AC%B9%E0%AD%87%E0%AC%81%E0%A5%A4"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#009865] bg-white px-5 py-3 text-xs font-bold text-[#009865] transition-colors hover:bg-[#009865] hover:text-white"
            >
              <MessageCircle className="h-4 w-4" /><T k="WhatsApp: +91 94394 37275" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
