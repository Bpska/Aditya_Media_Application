'use client';

import { useState, type FormEvent } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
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
  if (file.size <= 550 * 1024) {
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
    const maxDim = 1600;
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
    for (const quality of [0.85, 0.72, 0.58, 0.44]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, outType, quality));
      if (blob && (blob.size <= 580 * 1024 || quality === 0.44)) {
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
  const [file, setFile] = useState<File | null>(null);
  const [fileVersion, setFileVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const list = useList<LibraryImage>('media/images', { page, limit: 12 });

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setError('');
    setNotice('');
    if (file.size > 25 * 1024 * 1024) {
      setError('Choose a PNG, JPEG, or WebP file up to 25 MB.');
      return;
    }
    setBusy(true);
    try {
      const originalKb = Math.round(file.size / 1024);
      const { blob, filename, compressed } = await compressImage(file);
      if (blob.size > 650 * 1024) {
        setError('Image is still over 650 KB after compression. Try a smaller image.');
        return;
      }
      const item = await api<LibraryImage>('media/images', {
        method: 'POST',
        body: JSON.stringify({ filename: filename.slice(0, 140), data: await asBase64(blob) }),
      });
      setFile(null);
      setFileVersion((version) => version + 1);
      const finalKb = Math.round(blob.size / 1024);
      setNotice(
        compressed
          ? `Image auto-compressed (${originalKb} KB → ${finalKb} KB) and uploaded.`
          : 'Image uploaded.',
      );
      if (onChoose) onChoose(item);
      else if (page === 1) await list.reload();
      else setPage(1);
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={upload} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-subtle p-4">
        <label className="min-w-0 flex-1 text-sm font-medium">
          Upload an image
          <input key={fileVersion} type="file" name="image" accept="image/jpeg,image/png,image/webp" className={`mt-1 ${engInput}`}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          <span className="mt-1 block text-xs text-muted">PNG, JPEG, or WebP · Auto-compresses large images before upload</span>
        </label>
        <button type="submit" className={engBtnPrimary} disabled={!file || busy}>
          <Upload size={16} aria-hidden /> {busy ? 'Uploading…' : 'Upload image'}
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
                {onChoose && <button type="button" className={engBtnGhost} onClick={() => onChoose(image)}>Use image</button>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="flex items-center gap-2 text-sm text-muted"><ImageIcon size={18} aria-hidden /> No images yet. Upload your first image above.</p>}
      {list.data && <Pager page={page} limit={list.data.limit} total={list.data.total} onPage={setPage} />}
    </div>
  );
}

export function ImagePicker({ value, onChoose, onClear }: {
  value?: string | null;
  onChoose: (image: LibraryImage) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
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
