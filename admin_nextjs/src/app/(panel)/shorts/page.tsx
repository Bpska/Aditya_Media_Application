'use client';
import { useState } from 'react';
import {
  Clapperboard,
  Upload,
  ArrowUp,
  CheckCircle2,
  Film,
  Smartphone,
  MonitorPlay,
  X,
  Image as ImageIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

type VideoFormat = 'short' | 'long';

type ShortItem = {
  id: string;
  caption: string | null;
  language: string;
  status: string;
  likeCount: number;
  shareCount?: number;
  viewCount: number;
  createdAt: string;
  videoMedia?: { durationSec?: number | null; posterUrl?: string | null } | null;
};

export default function ShortsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | VideoFormat>('all');
  const { data, error, loading, reload } = useList<ShortItem>('admin/shorts', { page, status });

  const [videoFormat, setVideoFormat] = useState<VideoFormat>('long');
  const [caption, setCaption] = useState('');
  const [language, setLanguage] = useState<'od' | 'en' | 'hi'>('od');
  const [files, setFiles] = useState<File[]>([]);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState('');
  const [thumbBusyId, setThumbBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ShortItem | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editLang, setEditLang] = useState<'od' | 'en' | 'hi'>('od');
  const [editBusy, setEditBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [quality, setQuality] = useState<'720p' | '1080p' | '2k' | '4k'>('1080p');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadBytes, setUploadBytes] = useState<{ loaded: number; total: number }>({ loaded: 0, total: 0 });
  const [uploadStage, setUploadStage] = useState<'idle' | 'uploading' | 'processing' | 'publishing'>('idle');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  function acceptFiles(picked: File[]) {
    if (!picked.length) return;
    const oversized = picked.find((f) => f.size > 1024 * 1024 * 1024);
    if (oversized) {
      setErr(`"${oversized.name}" exceeds 1 GB maximum size.`);
      return;
    }
    const nonVideo = picked.find((f) => !f.type.startsWith('video/'));
    if (nonVideo) {
      setErr(`"${nonVideo.name}" is not a supported video file.`);
      return;
    }
    setErr('');
    setFiles(picked);
    // Auto-detect orientation/duration on first video to suggest Short vs Long Video.
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    const url = URL.createObjectURL(picked[0]);
    probe.onloadedmetadata = () => {
      const isVertical = probe.videoHeight > probe.videoWidth;
      const isUnderMinute = Number.isFinite(probe.duration) && probe.duration > 0 && probe.duration <= 60;
      setVideoFormat(isVertical || isUnderMinute ? 'short' : 'long');
      URL.revokeObjectURL(url);
    };
    probe.onerror = () => URL.revokeObjectURL(url);
    probe.src = url;
  }

  function compressImageToBase64(file: File): Promise<{ base64: string; filename: string }> {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not compress image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const isPng = file.type === 'image/png';
        const mime = isPng ? 'image/webp' : 'image/jpeg';
        let qualityStep = 0.82;
        let dataUrl = canvas.toDataURL(mime, qualityStep);
        let base64 = dataUrl.split(',')[1] ?? '';
        while (base64.length > 840_000 && qualityStep > 0.35) {
          qualityStep -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', qualityStep);
          base64 = dataUrl.split(',')[1] ?? '';
        }
        const ext = dataUrl.startsWith('data:image/webp') ? '.webp' : '.jpg';
        const filename = file.name.replace(/\.[^.]+$/, '') + ext;
        if (!base64) {
          reject(new Error('Could not encode thumbnail image.'));
          return;
        }
        resolve({ base64, filename });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read thumbnail image.'));
      };
      img.src = url;
    });
  }

  async function uploadThumbnailFile(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) {
      throw new Error('Thumbnail must be an image file.');
    }
    const { base64, filename } = await compressImageToBase64(file);
    const res = await api<{ id: string; cdnUrl: string }>('media/images', {
      method: 'POST',
      body: JSON.stringify({ filename: filename.slice(0, 140), data: base64 }),
    });
    return res.cdnUrl;
  }

  async function updateRowThumbnail(shortId: string, file: File) {
    setErr('');
    setOk('');
    setThumbBusyId(shortId);
    try {
      const posterUrl = await uploadThumbnailFile(file);
      await api(`admin/shorts/${shortId}/thumbnail`, {
        method: 'PATCH',
        body: JSON.stringify({ posterUrl }),
      });
      setOk('Video thumbnail updated.');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setThumbBusyId(null);
    }
  }

  function adminImgSrc(url?: string | null) {
    if (!url) return '';
    if (url.startsWith('/media/')) return `/api/admin${url}`;
    if (url.startsWith('/api/v1/media/')) return `/api/admin${url.replace('/api/v1', '')}`;
    return url;
  }

  async function setShortStatus(id: string, s: string) {
    setErr('');
    try {
      await api(`admin/shorts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: s }) });
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  function startEdit(item: ShortItem) {
    setEditing(item);
    setEditCaption(item.caption ?? '');
    setEditLang((item.language as 'od' | 'en' | 'hi') || 'od');
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setErr('');
    setOk('');
    setEditBusy(true);
    try {
      await api(`admin/shorts/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          caption: editCaption.trim(),
          language: editLang,
        }),
      });
      setEditing(null);
      setOk('Video details updated.');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setEditBusy(false);
    }
  }

  async function deleteShort(item: ShortItem) {
    if (!confirm(`Delete "${item.caption || 'this video'}"?`)) return;
    setErr('');
    setOk('');
    try {
      await api(`admin/shorts/${item.id}`, { method: 'DELETE' });
      if (editing?.id === item.id) setEditing(null);
      setOk('Video deleted.');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  function uploadVideoWithProgress(
    form: FormData,
    onProgress: (loaded: number, total: number) => void,
    onProcessing: () => void,
  ): Promise<{ id: string }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/upload/video');
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          onProgress(ev.loaded, ev.total);
          if (ev.loaded >= ev.total) onProcessing();
        }
      };
      xhr.upload.onload = () => onProcessing();
      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && json?.id) {
            resolve(json as { id: string });
          } else {
            reject(new Error(json?.message ?? `Upload failed (${xhr.status}).`));
          }
        } catch {
          reject(new Error(`Upload failed (${xhr.status}).`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error while uploading video.'));
      xhr.send(form);
    });
  }

  async function createShort(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    if (!files.length) {
      setErr('Please select or drop a video file to upload.');
      return;
    }

    setBusy(true);
    try {
      let uploadedPosterUrl: string | undefined;
      if (thumbFile) {
        setProgress('Uploading thumbnail…');
        uploadedPosterUrl = await uploadThumbnailFile(thumbFile);
      }
      for (let i = 0; i < files.length; i++) {
        const current = files[i];
        if (current.size > 1024 * 1024 * 1024) {
          throw new Error(`"${current.name}" exceeds 1 GB maximum size.`);
        }
        setUploadPct(0);
        setUploadBytes({ loaded: 0, total: current.size });
        setUploadStage('uploading');
        setProgress(
          files.length > 1
            ? `Video ${i + 1} of ${files.length} · ${current.name}`
            : current.name,
        );
        const form = new FormData();
        form.append('file', current, current.name);
        form.append('quality', quality);
        const uploadJson = await uploadVideoWithProgress(
          form,
          (loaded, total) => {
            setUploadBytes({ loaded, total });
            setUploadPct(Math.min(99, Math.round((loaded / total) * 100)));
          },
          () => {
            setUploadPct(100);
            setUploadStage('processing');
          },
        );
        setUploadStage('publishing');
        await api('shorts', {
          method: 'POST',
          body: JSON.stringify({
            videoMediaId: uploadJson.id,
            caption: caption.trim() || current.name.replace(/\.[^.]+$/, ''),
            language,
            posterUrl: uploadedPosterUrl,
          }),
        });
      }
      setOk(
        files.length === 1
          ? `${videoFormat === 'short' ? 'Short video' : 'Long video'} published.`
          : `${files.length} videos published.`,
      );

      setCaption('');
      setFiles([]);
      if (thumbPreview) URL.revokeObjectURL(thumbPreview);
      setThumbFile(null);
      setThumbPreview('');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setProgress('');
      setUploadPct(0);
      setUploadBytes({ loaded: 0, total: 0 });
      setUploadStage('idle');
      setBusy(false);
    }
  }

  function itemFormat(item: ShortItem): VideoFormat {
    const dur = item.videoMedia?.durationSec;
    if (typeof dur === 'number' && dur > 0 && dur <= 60) return 'short';
    return 'long';
  }

  const visibleItems = (data?.items ?? []).filter((item) =>
    formatFilter === 'all' ? true : itemFormat(item) === formatFilter,
  );

  return (
    <>
      <PageHeader
        title="Video Studio"
        sub="Upload Short videos (vertical) or Long videos (widescreen) for the Community feed."
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-line bg-white p-1 shadow-xs">
          {[
            { value: '', label: 'All' },
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
            { value: 'archived', label: 'Archived' },
          ].map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                status === tab.value
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-line bg-white p-1 shadow-xs">
          {[
            { value: 'all', label: 'All Formats' },
            { value: 'short', label: 'Short Videos' },
            { value: 'long', label: 'Long Videos' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFormatFilter(tab.value as 'all' | VideoFormat)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                formatFilter === tab.value
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="h-fit p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Upload Video</h2>
              <p className="text-xs text-muted">Choose video format &amp; drop files below</p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
              Max 1 GB
            </span>
          </div>

          <form onSubmit={createShort} className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setVideoFormat('short')}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  videoFormat === 'short'
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                    : 'border-line bg-white hover:bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    videoFormat === 'short' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Smartphone className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink">Short Video</p>
                  <p className="text-[11px] text-muted">9:16 Vertical · ≤ 60s</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setVideoFormat('long')}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  videoFormat === 'long'
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                    : 'border-line bg-white hover:bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    videoFormat === 'long' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <MonitorPlay className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink">Long Video</p>
                  <p className="text-[11px] text-muted">16:9 Widescreen · Full</p>
                </div>
              </button>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                acceptFiles(Array.from(e.dataTransfer.files ?? []));
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
                dragging
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40'
              }`}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-ink">
                Drag and drop video files to upload
              </p>
              <p className="mt-1 text-xs text-muted">
                MP4, MOV or WebM · Up to 1 GB each · Auto compressed
              </p>
              <span className="mt-3 inline-flex items-center rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white">
                Select files
              </span>
              <input
                type="file"
                multiple
                accept="video/*"
                className="hidden"
                onChange={(e) => acceptFiles(Array.from(e.target.files ?? []))}
              />
            </label>

            {files.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-line bg-slate-50 p-2.5">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 text-xs shadow-2xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Film className="h-4 w-4 shrink-0 text-blue-600" />
                      <span className="truncate font-medium text-ink">{f.name}</span>
                      <span className="shrink-0 text-[11px] text-muted tabular-nums">
                        {(f.size / (1024 * 1024)).toFixed(1)} MB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Remove file"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <Field label="Thumbnail (optional)" hint="Recommended ratio: 16:9 (1280×720 px) for Long videos · 9:16 (1080×1920 px) for Short videos.">
              <div className="flex items-center gap-3">
                {thumbPreview ? (
                  <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumbPreview} alt="Thumbnail preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(thumbPreview);
                        setThumbFile(null);
                        setThumbPreview('');
                      }}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-black"
                      aria-label="Remove thumbnail"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-xs font-medium text-ink hover:border-blue-400 hover:bg-blue-50/40">
                  <ImageIcon className="h-4 w-4 text-blue-600" />
                  <span className="truncate">{thumbFile ? thumbFile.name : 'Set thumbnail image…'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const img = e.target.files?.[0];
                      if (!img) return;
                      if (thumbPreview) URL.revokeObjectURL(thumbPreview);
                      setThumbFile(img);
                      setThumbPreview(URL.createObjectURL(img));
                    }}
                  />
                </label>
              </div>
            </Field>

            <Field label="Title / Caption">
              <textarea
                rows={2}
                className={engInput}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={
                  videoFormat === 'short'
                    ? 'Short clip title or highlight…'
                    : 'Full video title or Jatra performance name…'
                }
              />
            </Field>

            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Quality">
                <select
                  className={engInput}
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as '720p' | '1080p' | '2k' | '4k')}
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p FHD</option>
                  <option value="2k">2K</option>
                  <option value="4k">4K</option>
                </select>
              </Field>
              <Field label="Language">
                <select
                  className={engInput}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'od' | 'en' | 'hi')}
                >
                  <option value="od">Odia</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </select>
              </Field>
            </div>

            {err && <Notice kind="error">{err}</Notice>}
            {ok && <Notice kind="ok">{ok}</Notice>}

            {busy && (
              <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50/70 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-md">
                    {uploadStage === 'publishing' ? (
                      <CheckCircle2 className="h-5 w-5 animate-pulse" />
                    ) : uploadStage === 'processing' ? (
                      <Film className="h-5 w-5 animate-spin" />
                    ) : (
                      <ArrowUp className="h-5 w-5 animate-bounce" />
                    )}
                    <span className="absolute inset-0 animate-ping rounded-full border-2 border-blue-400/60" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-blue-950">
                        {uploadStage === 'uploading'
                          ? `Uploading ${videoFormat === 'short' ? 'Short' : 'Long'} video…`
                          : uploadStage === 'processing'
                          ? `Processing & compressing (${quality})…`
                          : 'Publishing to Community feed…'}
                      </p>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-blue-700">
                        {uploadPct}%
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-600">
                      {progress}
                    </p>
                  </div>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      uploadStage === 'processing'
                        ? 'animate-pulse bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600'
                        : 'bg-gradient-to-r from-blue-600 to-cyan-500'
                    }`}
                    style={{ width: `${Math.max(4, uploadPct)}%` }}
                  />
                </div>
                {uploadBytes.total > 0 && (
                  <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums text-slate-500">
                    <span>
                      {(uploadBytes.loaded / (1024 * 1024)).toFixed(1)} MB / {(uploadBytes.total / (1024 * 1024)).toFixed(1)} MB
                    </span>
                    <span>
                      {uploadStage === 'uploading'
                        ? 'Transferring'
                        : uploadStage === 'processing'
                        ? 'FFmpeg encoding'
                        : 'Almost done'}
                    </span>
                  </div>
                )}
              </div>
            )}

            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Upload className="h-4 w-4" />
              {busy
                ? 'Uploading…'
                : files.length > 1
                ? `Upload ${files.length} ${videoFormat === 'short' ? 'Short' : 'Long'} videos`
                : `Publish ${videoFormat === 'short' ? 'Short video' : 'Long video'}`}
            </button>
          </form>
        </Card>

        <Card className="overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-ink">Uploaded Videos</h2>
              <p className="text-xs text-muted">Manage visibility, format, and engagement</p>
            </div>
            {data && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {visibleItems.length} shown
              </span>
            )}
          </div>
          {editing && (
            <form
              onSubmit={saveEdit}
              className="border-b border-line bg-blue-50/40 px-5 py-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold text-ink">Edit Video Details</p>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-200"
                  aria-label="Close edit"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  className={`${engInput} sm:col-span-2`}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  placeholder="Video title / caption…"
                />
                <select
                  className={engInput}
                  value={editLang}
                  onChange={(e) => setEditLang(e.target.value as 'od' | 'en' | 'hi')}
                >
                  <option value="od">Odia</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {editBusy ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          )}
          {error ? (
            <div className="p-5"><Notice kind="error">{error}</Notice></div>
          ) : loading && !data ? (
            <table className="w-full">
              <tbody><TableSkeleton cols={4} /></tbody>
            </table>
          ) : !visibleItems.length ? (
            <EmptyState
              icon={<Clapperboard className="h-6 w-6" />}
              title="No videos found"
              hint="Drag and drop a Short or Long video on the left to publish."
            />
          ) : (
            <div className="divide-y divide-line">
              {visibleItems.map((s) => {
                const fmt = itemFormat(s);
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-subtle/40"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div className="relative flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-900 text-white shadow-2xs">
                        {s.videoMedia?.posterUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={adminImgSrc(s.videoMedia.posterUrl)}
                            alt=""
                            className="h-full w-full object-cover opacity-85"
                          />
                        ) : (
                          <Film className="h-5 w-5 text-slate-400" />
                        )}
                        <span
                          className={`absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            fmt === 'short'
                              ? 'bg-purple-600/90 text-white'
                              : 'bg-blue-600/90 text-white'
                          }`}
                        >
                          {fmt === 'short' ? 'SHORT' : 'LONG'}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">
                          {s.caption ?? 'Untitled video'}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <Status value={s.status} />
                          <span className="uppercase">{s.language}</span>
                          <span>·</span>
                          <span className="tabular-nums">{s.viewCount} views</span>
                          <span>·</span>
                          <span className="tabular-nums">{s.likeCount} likes</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <label className="cursor-pointer rounded-lg border border-line bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-slate-100">
                        {thumbBusyId === s.id
                          ? 'Saving…'
                          : s.videoMedia?.posterUrl
                          ? 'Change thumb'
                          : 'Set thumbnail'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={thumbBusyId === s.id}
                          onChange={(e) => {
                            const img = e.target.files?.[0];
                            if (img) updateRowThumbnail(s.id, img);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <select
                        className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink shadow-2xs focus:border-blue-500 focus:outline-none"
                        value={s.status}
                        onChange={(e) => {
                          if (e.target.value !== s.status) {
                            setShortStatus(s.id, e.target.value);
                          }
                        }}
                        aria-label="Video status"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => startEdit(s)}
                        className="rounded-lg border border-line bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-ink"
                        title="Edit video"
                        aria-label="Edit video"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteShort(s)}
                        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        title="Delete video"
                        aria-label="Delete video"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
        </Card>
      </div>
    </>
  );
}
