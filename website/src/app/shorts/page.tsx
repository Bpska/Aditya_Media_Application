import { Clapperboard, Heart, Eye, BadgeCheck } from 'lucide-react';
import { apiGet } from '@/lib/api';

type ShortItem = {
  id: string;
  caption: string | null;
  language: string;
  likeCount: number;
  viewCount: number;
  videoMedia?: { hlsUrl?: string | null; posterUrl?: string | null; cdnUrl?: string | null } | null;
  troupe?: { name: string; district: string | null; isVerified: boolean } | null;
};

export default async function ShortsPage() {
  const res = await apiGet<{ items: ShortItem[] }>('/shorts/feed?limit=24');
  const items = res?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Jatra Shorts</h1>
        <p className="mt-1 text-sm text-muted">Short-form stage clips, backstage reels, and artist highlights from Odisha Jatra troupes.</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-12 text-center shadow-sm">
          <Clapperboard className="mx-auto h-8 w-8 text-amber" />
          <p className="mt-3 text-base font-semibold text-ink">No Jatra Shorts published yet</p>
          <p className="mt-1 text-sm text-muted">Uploaded and published Jatra Shorts from the Admin Dashboard will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((s) => (
            <div key={s.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm">
              <div className="relative aspect-[9/14] bg-brown-deep text-white flex items-center justify-center">
                {s.videoMedia?.posterUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.videoMedia.posterUrl} alt={s.caption ?? 'Jatra Short'} className="h-full w-full object-cover" />
                ) : (
                  <Clapperboard className="h-10 w-10 text-amber/80" />
                )}
                <span className="absolute right-2.5 top-2.5 rounded bg-black/55 px-2 py-0.5 text-[11px] font-semibold uppercase">
                  {s.language}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  {s.troupe && (
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-brown">
                      {s.troupe.name}
                      {s.troupe.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-ok" />}
                    </p>
                  )}
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-ink">{s.caption ?? 'Jatra Short Reel'}</p>
                </div>
                <div className="mt-3 flex items-center gap-4 border-t border-line pt-2.5 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {s.viewCount}</span>
                  <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {s.likeCount}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
