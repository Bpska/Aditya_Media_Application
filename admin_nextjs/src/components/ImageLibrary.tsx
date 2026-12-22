'use client';

import { useState, type FormEvent } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { PageHeader, Card } from '@/components/ui';
import { Notice, engInput, engBtnGhost, engBtnPrimary } from '@/components/engagement';
import Pager from '@/components/Pager';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

export type LibraryImage = {
  id: string;
  cdnUrl: string;
  originalUrl: string | null;
  sizeBytes: number | null;
  createdAt: string;
};

export function imagePreviewUrl(url: string) {
  if (/^\/media\/[0-9a-f-]{36}\/image$/i.test(url)) return '/api/admin' + url;
  return url;
}

async function compressImage(file: File): Promise<{ blob: Blob; filename: string; compressed: boolean }> {
  if (file.size <= 1200 * 1024) {
    return { blob: file, filename: file.name, compressed: false };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image for compression'));
      el.src = url;
    });
    const maxDim = 1920;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: file, filename: file.name, compressed: false };
    ctx.drawImage(img, 0, 0, width, height);

    const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const ext = outType === 'image/webp' ? '.webp' : '.jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '');
    for (const quality of [0.88, 0.78, 0.65, 0.50]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, outType, quality));
      if (blob && (blob.size <= 1500 * 1024 || quality === 0.50)) {
        return { blob, filename: `${baseName}${ext}`, compressed: true };
      }
    }
    return { blob: file, filename: file.name, compressed: false };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function asBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read this image'));
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.readAsDataURL(file);
  });
}

export function ImageLibrary({ onChoose }: { onChoose?: (image: LibraryImage) => void }) {
  const [page, setPage] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [fileVersion, setFileVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const list = useList<LibraryImage>('media/images', { page, limit: 12 });

  async function deleteImage(image: LibraryImage) {
    if (!confirm(`Delete "${image.originalUrl ?? 'this image'}" from the Image Library?`)) return;
    setError('');
    setNotice('');
    setDeletingId(image.id);
    try {
      await api(`media/images/${image.id}`, { method: 'DELETE' });
      setNotice('Image deleted.');
      await list.reload();
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setDeletingId(null);
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length) return;
    setError('');
    setNotice('');
    for (const f of files) {
      if (f.size > 25 * 1024 * 1024) {
        setError(`"${f.name}" exceeds 25 MB. Choose PNG, JPEG, or WebP files up to 25 MB.`);
        return;
      }
    }
    setBusy(true);
    try {
      let lastItem: LibraryImage | null = null;
      let uploadedCount = 0;
      for (let i = 0; i < files.length; i++) {
        const current = files[i];
        setProgress(files.length > 1 ? `Uploading ${i + 1}/${files.length}…` : 'Uploading…');
        const { blob, filename } = await compressImage(current);
        if (blob.size > 20 * 1024 * 1024) {
          throw new Error(`"${current.name}" is still over 20 MB after compression.`);
        }
        lastItem = await api<LibraryImage>('media/images', {
          method: 'POST',
          body: JSON.stringify({ filename: filename.slice(0, 140), data: await asBase64(blob) }),
        });
        uploadedCount++;
      }
      setFiles([]);
      setFileVersion((version) => version + 1);
      setNotice(
        uploadedCount === 1
          ? 'Image uploaded.'
          : `${uploadedCount} images uploaded successfully.`,
      );
      if (onChoose && lastItem) onChoose(lastItem);
      else if (page === 1) await list.reload();
      else setPage(1);
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setProgress('');
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={upload} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-subtle p-4">
        <label className="min-w-0 flex-1 text-sm font-medium">
          Upload image(s)
          <input
            key={fileVersion}
            type="file"
            name="image"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className={`mt-1 ${engInput}`}
            onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
          />
          <span className="mt-1 block text-xs text-muted">
            PNG, JPEG, or WebP · Select one or multiple images · Auto-compresses before upload
          </span>
          <span className="mt-1 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
            Recommended ratios — Desktop Hero / Blog / Video: 16:9 (1920×1080 / 1280×720) · Mobile Hero: 4:3 (1200×900) · Greetings: 4:5 (1080×1350) · Health: 1:1 (800×800)
          </span>
        </label>
        <button type="submit" className={engBtnPrimary} disabled={!files.length || busy}>
          <Upload size={16} aria-hidden /> {busy ? (progress || 'Uploading…') : files.length > 1 ? `Upload ${files.length} images` : 'Upload image'}
        </button>
      </form>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="ok">{notice}</Notice>}
      {list.error ? (
        <div><Notice kind="error">{list.error}</Notice><button className={engBtnGhost} onClick={list.reload}>Retry</button></div>
      ) : list.loading ? <p className="text-sm text-muted">Loading images…</p> : list.data?.items.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.data.items.map((image) => (
            <li key={image.id} className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
              {/* Library assets are uploaded at runtime and the admin proxy requires a session cookie. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imagePreviewUrl(image.cdnUrl)} alt="" loading="lazy" className="aspect-video w-full bg-subtle object-cover" />
              <div className="space-y-2 p-3">
                <p className="truncate text-sm font-medium" title={image.originalUrl ?? undefined}>{image.originalUrl ?? 'Image'}</p>
                <p className="text-xs text-muted">{image.sizeBytes ? Math.ceil(image.sizeBytes / 1024) + ' KB · ' : ''}{new Date(image.createdAt).toLocaleDateString()}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onChoose && <button type="button" className={engBtnGhost} onClick={() => onChoose(image)}>Use image</button>}
                  <button
                    type="button"
                    disabled={deletingId === image.id}
                    onClick={() => deleteImage(image)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                    title="Delete image"
                  >
                    <Trash2 size={14} aria-hidden />
                    {deletingId === image.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="flex items-center gap-2 text-sm text-muted"><ImageIcon size={18} aria-hidden /> No images yet. Upload your first image above.</p>}
      {list.data && <Pager page={page} limit={list.data.limit} total={list.data.total} onPage={setPage} />}
    </div>
  );
}

export function ImagePicker({ value, onChoose, onClear, ratioHint }: {
  value?: string | null;
  onChoose: (image: LibraryImage) => void;
  onClear: () => void;
  ratioHint?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2.5">
      {ratioHint && (
        <p className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-[11px] font-semibold text-blue-800">
          {ratioHint}
        </p>
      )}
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imagePreviewUrl(value)} alt="Current image preview" className="aspect-video w-full rounded-xl border border-line bg-subtle object-cover" />
      )}
      <div className="flex flex-wrap gap-2">
        <button className={engBtnGhost} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ImageIcon size={16} aria-hidden /> {open ? 'Close image library' : 'Choose image'}
        </button>
        {value && <button className={engBtnGhost} type="button" onClick={onClear}>Remove image</button>}
      </div>
      {open && (
        <ImageLibrary onChoose={(image) => { onChoose(image); setOpen(false); }} />
      )}
    </div>
  );
}

export default function ImagesPage() {
  return (
    <>
      <PageHeader title="Image Library" sub="Upload and preview artwork for posts, blogs, and the mobile Home banner." />
      <Card className="p-5"><ImageLibrary /></Card>
    </>
  );
}
