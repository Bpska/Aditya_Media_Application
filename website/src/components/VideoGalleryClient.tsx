'use client';
import T from '@/components/T';
import { useEffect, useRef, useState } from 'react';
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
      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-brown to-[#0082B8]">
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
  const preview = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (previewVideo) preview.current?.showModal();
  }, [previewVideo]);

  const categoryCounts = new Map<string, number>();
  for (const v of videos) {
    const cat = v.category.trim() || 'Entertainment';
    categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
  }
  const categories = ['All', ...Array.from(categoryCounts.keys())];

  const filtered =
    selected === 'All'
      ? videos
      : videos.filter((v) => (v.category.trim() || 'Entertainment') === selected);

  return (
    <div>
      <div className="video-filters mb-8 flex gap-2 overflow-x-auto pb-3">
        {categories.map((category) => {
          const active = selected === category;
          const count =
            category === 'All' ? videos.length : (categoryCounts.get(category) ?? 0);
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelected(category)}
              aria-pressed={active}
              className={`min-h-11 shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition-all duration-200 sm:px-4 ${
                active
                  ? 'bg-brown text-white shadow-sm'
                  : 'border border-line bg-white text-brown hover:border-amber-bright hover:bg-subtle'
              }`}
            >
              {t(category)}{' '}
              <span className={`ml-1 opacity-75 ${active ? 'text-sky-200' : 'text-slate-500'}`}>
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-semibold text-brown">
            <T k="No videos in this category yet." />
          </p>
        </div>
      ) : (
        <div className="video-grid virtual-list grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v, idx) => (
            <article
              key={v.id}
              style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
              className="editorial-card animate-fade-in-up flex min-w-0 flex-col overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setPreviewVideo(v)}
                aria-label={`${t('Watch Video')} · ${t(v.title)}`}
                className="group relative aspect-video w-full overflow-hidden bg-brown text-left"
              >
                <VideoThumbnail youtubeId={v.youtubeId} posterUrl={v.posterUrl} />
                <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full bg-brown/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {t(v.category)}
                </span>
                <span className="absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  {v.duration}
                </span>
                <div className="absolute inset-0 grid place-items-center bg-black/20 transition-colors group-hover:bg-black/35">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-brown text-white shadow-lg transition-transform group-hover:scale-110">
                    <Play className="ml-0.5 h-5 w-5 fill-white" />
                  </span>
                </div>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-brown">{t(v.author)}</span>
                    <time dateTime={v.date}>{v.dateLabels[lang]}</time>
                  </div>
                  <h2 className="mt-2 text-base font-bold leading-snug text-ink">
                    {t(v.title)}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">{t(v.subtitle)}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber transition-colors hover:text-brown"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {t('Preview Video')}
                  </button>
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brown transition-colors hover:text-amber"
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
        <dialog
          ref={preview}
          aria-label={t(previewVideo.title)}
          className="m-auto w-[min(92vw,56rem)] rounded-2xl bg-ink backdrop:bg-ink/85 backdrop:backdrop-blur-sm"
          onClick={() => preview.current?.close()}
          onClose={() => setPreviewVideo(null)}
        >
          <div
            className="overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="truncate pr-3 text-sm font-bold">{t(previewVideo.title)}</p>
              <button
                type="button"
                onClick={() => preview.current?.close()}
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
                    className="inline-flex items-center gap-2 rounded-full bg-amber px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-hover"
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
                className="inline-flex items-center gap-1 font-bold text-amber-bright hover:underline"
              >
                <Tv className="h-3.5 w-3.5" />
                {t('Open on YouTube')}
              </a>
            </div>
          </div>
        </dialog>
      )}

      {/* Channel CTA */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-subtle p-6">
        <div>
          <p className="text-sm font-bold text-brown">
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
            className="inline-flex items-center gap-1.5 rounded-full bg-brown px-4 py-2 text-xs font-bold text-white hover:bg-amber"
          >
            <Tv className="h-3.5 w-3.5" /> <T k="Visit YouTube Channel" />
          </a>
          <a
            href="https://wa.me/919999999999"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-brown px-4 py-2 text-xs font-bold text-white hover:bg-brown"
          >
            <MessageCircle className="h-3.5 w-3.5" /> <T k="Contact Studio" />
          </a>
        </div>
      </div>
    </div>
  );
}
