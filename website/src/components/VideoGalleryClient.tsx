'use client';
import T from '@/components/T';
import { useState } from 'react';
import { ExternalLink, Play, Tv, MessageCircle, X } from 'lucide-react';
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
  videoSrc?: string;
  posterUrl?: string;
};

const CATEGORIES = [
  'All',
  'Comedy & Entertainment',
  'Film & Television',
  'Music',
  'Interviews',
  'Events',
];

const THUMBNAIL_SIZES = ['maxresdefault', 'mqdefault'];

function VideoThumbnail({ youtubeId, posterUrl }: { youtubeId?: string; posterUrl?: string }) {
  const [attempt, setAttempt] = useState(0);
  const size = THUMBNAIL_SIZES[attempt];

  if (posterUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={posterUrl} alt="" loading="lazy" className="block h-full w-full object-cover" />
    );
  }

  if (!youtubeId || !size) {
    return (
      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#002970] to-[#0082B8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand-logo.jpeg" alt="" width={60} height={60} className="h-15 w-15 rounded-full bg-white object-cover p-0.5" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={size}
      ref={(img) => {
        if (img?.complete && img.naturalWidth < 320) setAttempt(attempt + 1);
      }}
      src={`https://i.ytimg.com/vi/${youtubeId}/${size}.jpg`}
      alt=""
      loading="lazy"
      className="block h-full w-full object-cover"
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
  const [previewVideo, setPreviewVideo] = useState<GalleryVideo | null>(null);

  const filtered =
    selected === 'All'
      ? videos
      : videos.filter((v) => v.category === selected);

  return (
    <div>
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
              <button
                type="button"
                onClick={() => setPreviewVideo(v)}
                aria-label={`${t('Watch Video')} · ${t(v.title)}`}
                className="group relative aspect-video w-full overflow-hidden bg-[#002970] text-left"
              >
                <VideoThumbnail youtubeId={v.youtubeId} posterUrl={v.posterUrl} />
                <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full bg-[#002970]/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {t(v.category)}
                </span>
                <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  {v.duration}
                </span>
                <div className="absolute inset-0 grid place-items-center bg-black/20 transition-colors group-hover:bg-black/35">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-[#00BAF2] text-white shadow-lg transition-transform group-hover:scale-110">
                    <Play className="ml-0.5 h-5 w-5 fill-white" />
                  </span>
                </div>
              </button>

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

                <div className="mt-4 flex items-center justify-between border-t border-[#E2EEF8] pt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00BAF2] transition-colors hover:text-[#002970]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {t('Preview Video')}
                  </button>
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#002970] transition-colors hover:text-[#00BAF2]"
                  >
                    {t('Watch on YouTube')}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Video Preview Modal */}
      {previewVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(previewVideo.title)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-[#0B1220] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="truncate pr-3 text-sm font-bold">{t(previewVideo.title)}</p>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                aria-label="Close video preview"
                className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative aspect-video w-full bg-black">
              {previewVideo.videoSrc ? (
                <video
                  src={previewVideo.videoSrc}
                  poster={previewVideo.posterUrl}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full"
                />
              ) : previewVideo.youtubeId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${previewVideo.youtubeId}?autoplay=1&rel=0`}
                  title={previewVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand-logo.jpeg" alt="Aditya Media" className="h-16 w-16 rounded-full bg-white object-cover p-0.5" />
                  <p className="max-w-md text-sm text-slate-300">{t(previewVideo.title)}</p>
                  <a
                    href={previewVideo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#00BAF2] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#009FD4]"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    {t('Open on YouTube')}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-slate-300">
              <span>{t(previewVideo.author)} · {previewVideo.dateLabels[lang]}</span>
              <a
                href={previewVideo.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#00BAF2] hover:underline"
              >
                <Tv className="h-3.5 w-3.5" />
                {t('Open on YouTube')}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Channel CTA */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6">
        <div>
          <p className="text-sm font-bold text-[#002970]">
            <T k="Subscribe to Aditya Entertainment on YouTube" />
          </p>
          <p className="mt-1 text-xs text-slate-600">
            <T k="New Sambalpuri songs, Odia comedy sketches, and Jatra stage programs." />
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a
            href="https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#002970] px-4 py-2 text-xs font-bold text-white hover:bg-[#00BAF2]"
          >
            <Tv className="h-3.5 w-3.5" /> <T k="Visit YouTube Channel" />
          </a>
          <a
            href="https://wa.me/919999999999"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5" /> <T k="Contact Studio" />
          </a>
        </div>
      </div>
    </div>
  );
}
