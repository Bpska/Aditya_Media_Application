'use client';
import { useEffect, useState } from 'react';
import { Clapperboard, Plus, Upload } from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

type ShortItem = {
  id: string;
  caption: string | null;
  language: string;
  status: string;
  likeCount: number;
  shareCount?: number;
  viewCount: number;
  createdAt: string;
};

type TroupeOption = { id: string; name: string; district: string | null };

export default function ShortsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { data, error, loading, reload } = useList<ShortItem>('admin/shorts', { page, status });

  const [troupes, setTroupes] = useState<TroupeOption[]>([]);
  const [caption, setCaption] = useState('');
  const [language, setLanguage] = useState<'od' | 'en' | 'hi'>('od');
  const [troupeId, setTroupeId] = useState('');
  const [playbackUrl, setPlaybackUrl] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState<'720p' | '1080p' | '2k' | '4k'>('1080p');
  const [videoMediaId, setVideoMediaId] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    api<{ items: TroupeOption[] }>('admin/troupes?limit=100')
      .then((res) => setTroupes(res.items ?? []))
      .catch(() => setTroupes([]));
  }, []);

  async function setShortStatus(id: string, s: string) {
    setErr('');
    try {
      await api(`admin/shorts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: s }) });
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  async function createShort(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    if (!file && !videoMediaId.trim() && !playbackUrl.trim()) {
      setErr('Choose a video file or enter a hosted video link.');
      return;
    }

    setBusy(true);
    try {
      let mediaId = videoMediaId.trim();
      let compressionNote = '';
      if (playbackUrl.trim()) {
        const asset = await api<{ id: string }>('media/video-link', { method: 'POST',
          body: JSON.stringify({ url: playbackUrl.trim(), posterUrl: posterUrl.trim() || undefined }) });
        mediaId = asset.id;
      } else if (file) {
        if (file.size > 1024 * 1024 * 1024) {
          throw new Error('Video exceeds 1 GB maximum size.');
        }
        const form = new FormData();
        form.append('file', file, file.name);
        form.append('quality', quality);
        const uploadRes = await fetch('/api/upload/video', {
          method: 'POST',
          body: form,
        });
        const uploadJson = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok) {
          throw new Error(uploadJson?.message ?? 'Direct video upload failed.');
        }
        mediaId = uploadJson.id as string;
        if (uploadJson.compressed && uploadJson.originalBytes && uploadJson.compressedBytes) {
          const origMb = (uploadJson.originalBytes / (1024 * 1024)).toFixed(1);
          const compMb = (uploadJson.compressedBytes / (1024 * 1024)).toFixed(1);
          compressionNote = ` (auto-compressed ${origMb} MB → ${compMb} MB)`;
        }
      }

      await api('shorts', {
        method: 'POST',
        body: JSON.stringify({
          videoMediaId: mediaId,
          caption: caption.trim() || undefined,
          troupeId: troupeId || undefined,
          language,
        }),
      });

      setCaption('');
      setTroupeId('');
      setFile(null);
      setVideoMediaId('');
      setPlaybackUrl(''); setPosterUrl('');
      setOk(`Community video published${compressionNote}.`);
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Community Videos" sub="Publish hosted videos, assign troupes, and control visibility for the Community feed." />
      <div className="mb-4 flex items-center gap-3">
        <select
          className={`${engInput} w-auto`}
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          aria-label="Filter"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">New community video</h2>
          <form onSubmit={createShort} className="space-y-4">
            <Field label="Hosted video link" hint="A public HTTPS MP4, WebM or HLS link. Plays immediately without a separate upload.">
              <input type="url" className={engInput} value={playbackUrl} onChange={e => setPlaybackUrl(e.target.value)} placeholder="https://…/video.mp4" />
            </Field>
            <Field label="Poster image link (optional)">
              <input type="url" className={engInput} value={posterUrl} onChange={e => setPosterUrl(e.target.value)} placeholder="https://…/poster.jpg" />
            </Field>
            <Field label="Direct video upload (up to 1 GB)" hint="MP4/MOV/WebM up to 1 GB. Automatically compressed with ffmpeg on upload.">
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-line bg-subtle/40 px-3 py-2.5 text-sm text-ink hover:bg-subtle">
                <Upload className="h-4 w-4 text-muted" />
                <span className="truncate">
                  {file ? `${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)` : 'Choose video file (max 1 GB)…'}
                </span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0] ?? null;
                    if (picked && picked.size > 1024 * 1024 * 1024) {
                      setErr('Video exceeds 1 GB maximum size.');
                      setFile(null);
                      return;
                    }
                    setErr('');
                    setFile(picked);
                  }}
                />
              </label>
            </Field>
            <Field label="Compression Quality">
              <select
                className={engInput}
                value={quality}
                onChange={(e) => setQuality(e.target.value as '720p' | '1080p' | '2k' | '4k')}
              >
                <option value="720p">720p (Standard HD)</option>
                <option value="1080p">1080p (Full HD)</option>
                <option value="2k">2K (1440p)</option>
                <option value="4k">4K (2160p)</option>
              </select>
            </Field>
            <Field label="Or Media Asset UUID" hint="Optional if you already uploaded via the media API.">
              <input
                className={engInput}
                value={videoMediaId}
                onChange={(e) => setVideoMediaId(e.target.value)}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                disabled={Boolean(file)}
              />
            </Field>
            <Field label="Caption">
              <textarea
                rows={2}
                className={engInput}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Short description or Jatra scene title…"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Language">
                <select
                  className={engInput}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'od' | 'en' | 'hi')}
                >
                  <option value="od">Odia (od)</option>
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                </select>
              </Field>
              <Field label="Troupe (optional)">
                <select
                  className={engInput}
                  value={troupeId}
                  onChange={(e) => setTroupeId(e.target.value)}
                >
                  <option value="">None</option>
                  {troupes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            {err && <Notice kind="error">{err}</Notice>}
            {ok && <Notice kind="ok">{ok}</Notice>}
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Creating…' : 'Create short'}
            </button>
          </form>
        </Card>

        <Card className="overflow-x-auto lg:col-span-2">
          {error ? (
            <div className="p-5"><Notice kind="error">{error}</Notice></div>
          ) : loading && !data ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={stickyTh}>Caption</th>
                  <th className={stickyTh}>Lang</th>
                  <th className={stickyTh}>Status</th>
                  <th className={`${stickyTh} text-right`}>Views</th>
                  <th className={`${stickyTh} text-right`}>Likes</th>
                  <th className={`${stickyTh} text-right`}>Shares</th>
                  <th className={stickyTh}>Action</th>
                </tr>
              </thead>
              <tbody><TableSkeleton cols={7} /></tbody>
            </table>
          ) : !data?.items.length ? (
            <EmptyState icon={<Clapperboard className="h-6 w-6" />} title="No shorts yet" hint="Upload your first Jatra short using the form." />
          ) : (
            <table className="w-full min-w-[640px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Caption</th>
                  <th className={stickyTh}>Lang</th>
                  <th className={stickyTh}>Status</th>
                  <th className={`${stickyTh} text-right`}>Views</th>
                  <th className={`${stickyTh} text-right`}>Likes</th>
                  <th className={`${stickyTh} text-right`}>Shares</th>
                  <th className={stickyTh}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s.id} className="border-t border-line hover:bg-subtle/50">
                    <td className={`${td} max-w-[280px] truncate font-medium text-ink`}>{s.caption ?? '—'}</td>
                    <td className={`${td} uppercase text-xs text-muted`}>{s.language}</td>
                    <td className={td}><Status value={s.status} /></td>
                    <td className={`${td} text-right tabular-nums`}>{s.viewCount}</td>
                    <td className={`${td} text-right tabular-nums`}>{s.likeCount}</td>
                    <td className={`${td} text-right tabular-nums`}>{s.shareCount ?? 0}</td>
                    <td className={td}>
                      <select
                        className={`${engInput} w-auto py-1`}
                        value=""
                        onChange={(e) => e.target.value && setShortStatus(s.id, e.target.value)}
                        aria-label="Change status"
                      >
                        <option value="">Set status…</option>
                        {['published', 'draft', 'archived'].filter((x) => x !== s.status).map((x) => (
                          <option key={x} value={x}>{x}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
        </Card>
      </div>
    </>
  );
}
