import T from '@/components/T';
import type { Metadata } from 'next';
import { Tv } from 'lucide-react';
import VideoGalleryClient, { type GalleryVideo } from '@/components/VideoGalleryClient';
import { SITE_LOCALE, type SiteLang } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Video Gallery (ଭିଡିଓ ଗ୍ୟାଲେରୀ) — Aditya Foods & Media',
  description:
    'Watch official Aditya Entertainment Sambalpuri songs, Odia comedy sketches, and studio programs on YouTube.',
};

const VIDEOS: Omit<GalleryVideo, 'dateLabels'>[] = [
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

const galleryVideos: GalleryVideo[] = VIDEOS.map((video) => {
  const date = new Date(video.date);
  const format = (lang: SiteLang) => date.toLocaleDateString(SITE_LOCALE[lang], { dateStyle: 'medium', timeZone: 'UTC' });
  return { ...video, dateLabels: { en: format('en'), od: format('od'), hi: format('hi') } };
});

export default function VideosPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#002970]">
          <Tv className="h-4 w-4 text-red-600" /><T k="Aditya Foods & Media · Quality and Creativity" />
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-[#002970] sm:text-3xl">
          <T k="Video Gallery" />
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          <T k="A look at our YouTube channel and studio programs — Sambalpuri songs, Odia comedy, and cultural entertainment." />
        </p>
      </div>

      <VideoGalleryClient videos={galleryVideos} />
    </div>
  );
}
