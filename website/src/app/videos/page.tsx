import T from '@/components/T';
import type { Metadata } from 'next';
import { Tv } from 'lucide-react';
import VideoGalleryClient, { type GalleryVideo } from '@/components/VideoGalleryClient';
import { SITE_LOCALE, type SiteLang } from '@/lib/i18n';
import { apiGet, getWebsiteConfig, mediaUrl } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Media (ମିଡିଆ) — Aditya Media',
  description:
    'Watch official Aditya Entertainment Sambalpuri songs, Odia comedy sketches, Jatra highlights, and uploaded community media category-wise.',
};

type UploadedShort = {
  id: string;
  caption: string | null;
  language?: string | null;
  publishedAt?: string | null;
  createdAt?: string | null;
  videoMedia?: {
    cdnUrl?: string | null;
    originalUrl?: string | null;
    posterUrl?: string | null;
    durationSec?: number | null;
  } | null;
  troupe?: { name: string } | null;
};

const DEFAULT_VIDEOS: Omit<GalleryVideo, 'dateLabels'>[] = [
  {
    id: 'v1',
    category: 'Music',
    duration: '04:12',
    author: 'Aditya Media',
    date: '2025-08-15',
    title: 'Aditya Entertainment Presents New Sambalpuri Song Mann karuchhe thei thei // Aseema panda / Ruku suna',
    subtitle: 'Aditya Media Presents',
    url: 'https://www.youtube.com/watch?v=D8XJkADd0Vk',
    youtubeId: 'D8XJkADd0Vk',
  },
  {
    id: 'v2',
    category: 'Comedy & Entertainment',
    duration: '03:45',
    author: 'Aditya Media',
    date: '2025-09-02',
    title: 'Kisti Ru Sasti — Full Video · Purna Chandra Histriya, Tinga Bhaina, Mahesh Dash',
    subtitle: 'Aditya Media Presents',
    url: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
  },
  {
    id: 'v3',
    category: 'Comedy & Entertainment',
    duration: '05:30',
    author: 'Aditya Media',
    date: '2025-07-20',
    title: 'Pension Dela Tension — Full Video · Mahesh Dash, Aditya Entertainment',
    subtitle: 'Aditya Media Presents',
    url: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
  },
  {
    id: 'v4',
    category: 'Comedy & Entertainment',
    duration: '03:45',
    author: 'Aditya Media',
    date: '2025-09-02',
    title: 'Kistiru Dele Mukti Sarpanch Babu · Purna Chandra Histria, Arabinda Jena, Aditya Entertainment',
    subtitle: 'Aditya Media Presents',
    url: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
  },
  {
    id: 'v5',
    category: 'Music',
    duration: '03:14',
    author: 'Aditya Media',
    date: '2023-10-01',
    title: 'Ranga Bila — New Comedy Song · Aditya Entertainment',
    subtitle: 'Aditya Media Presents',
    url: 'https://youtube.com/@ss17523?si=ZnG7pZu12DHFMbuP',
  },
];

function extractYoutubeId(url: string): string | undefined {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
  return m?.[1];
}

function formatDuration(sec?: number | null): string {
  if (!sec || sec <= 0) return 'HD';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function makeDateLabels(iso: string): Record<SiteLang, string> {
  const d = new Date(iso);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const fmt = (lang: SiteLang) =>
    safe.toLocaleDateString(SITE_LOCALE[lang], { dateStyle: 'medium', timeZone: 'UTC' });
  return { en: fmt('en'), od: fmt('od'), hi: fmt('hi') };
}

export default async function VideosPage() {
  const [cfg, shortsRes] = await Promise.all([
    getWebsiteConfig(),
    apiGet<{ items: UploadedShort[] }>('/shorts/feed?limit=50'),
  ]);

  const uploaded: GalleryVideo[] = (shortsRes?.items ?? []).map((s) => {
    const rawVideo = s.videoMedia?.cdnUrl || s.videoMedia?.originalUrl || '';
    const resolvedVideo = mediaUrl(rawVideo) ?? undefined;
    const resolvedPoster = mediaUrl(s.videoMedia?.posterUrl) ?? undefined;
    const dateIso = s.publishedAt || s.createdAt || new Date().toISOString();
    return {
      id: `short-${s.id}`,
      category: s.troupe?.name ? `Jatra · ${s.troupe.name}` : 'Community Media',
      duration: formatDuration(s.videoMedia?.durationSec),
      author: s.troupe?.name || 'Aditya Media Studio',
      date: dateIso,
      dateLabels: makeDateLabels(dateIso),
      title: s.caption?.trim() || 'Aditya Media Official Video',
      subtitle: 'Aditya Media Studio',
      url: resolvedVideo || '/media',
      videoSrc: resolvedVideo,
      posterUrl: resolvedPoster,
    };
  });

  const cmsRaw = cfg?.['website.featuredVideos'];
  const curated: GalleryVideo[] =
    Array.isArray(cmsRaw) && cmsRaw.length > 0
      ? cmsRaw.map((v, idx) => {
          const ytId = extractYoutubeId(v.url || '');
          const isDirectVideo = /\.(mp4|webm|mov)(\?|$)/i.test(v.url || '');
          const todayIso = new Date().toISOString();
          return {
            id: `cms-${idx}`,
            category: v.category?.trim() || 'Entertainment',
            duration: 'HD',
            author: 'Aditya Media',
            date: todayIso,
            dateLabels: makeDateLabels(todayIso),
            title: v.title,
            subtitle: v.meta || 'Aditya Media Presents',
            url: v.url || '/media',
            youtubeId: ytId,
            videoSrc: isDirectVideo ? (mediaUrl(v.url) ?? v.url) : undefined,
            posterUrl: mediaUrl(v.thumb) ?? undefined,
          };
        })
      : DEFAULT_VIDEOS.map((v) => ({ ...v, dateLabels: makeDateLabels(v.date) }));

  const allVideos = [...uploaded, ...curated];
  const pageCopy = cfg?.['website.pageCopy'];
  const mediaBadge = pageCopy?.mediaBadge?.trim() || '';
  const mediaTitle = pageCopy?.mediaTitle?.trim() || '';
  const mediaSubtitle = pageCopy?.mediaSubtitle?.trim() || '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="interior-dark mb-9 text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-200">
          <Tv className="h-3.5 w-3.5 text-[#00BAF2]" />
          {mediaBadge || <T k="Aditya Media · Quality and Creativity" />}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
          {mediaTitle || <T k="Media" />}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-sky-100/85">
          {mediaSubtitle || (
            <T k="Explore all official Aditya Media videos, Sambalpuri music, comedy episodes, Jatra stage highlights, and community uploads organized category-wise." />
          )}
        </p>
      </div>
      <VideoGalleryClient videos={allVideos} />
    </div>
  );
}
