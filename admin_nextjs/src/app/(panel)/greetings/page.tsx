'use client';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Sparkle, Trash2, X } from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engInput, engBtnPrimary, engBtnGhost, stickyTh, TableSkeleton, EmptyState, IconAction,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import { ImagePicker, imagePreviewUrl } from '@/components/ImageLibrary';

type GreetingRow = {
  id: string;
  key: string;
  label: string;
  greeting: string;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
};

export default function GreetingsPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<GreetingRow>('admin/greetings', { page });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [key, setKey] = useState('');
  const [label, setLabel] = useState('');
  const [greeting, setGreeting] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const [bannerImages, setBannerImages] = useState<string[]>([]);
  const [bannerMsg, setBannerMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);

  useEffect(() => {
    api<{ items?: { key: string; value: unknown }[]; data?: { key: string; value: unknown }[] }>('admin/settings')
      .then((res) => {
        const list = res?.items ?? res?.data ?? [];
        const found = list.find((s) => s.key === 'festival.heroImages');
        if (found && Array.isArray(found.value)) {
          setBannerImages(found.value.filter((u): u is string => typeof u === 'string' && u.trim().length > 0));
        }
      })
      .catch(() => {});
  }, []);

  async function saveBanners(nextList: string[]) {
    try {
      await api('admin/settings/festival.heroImages', {
        method: 'PUT',
        body: JSON.stringify({ value: nextList }),
      });
      setBannerMsg({ k: 'ok', t: `Saved ${nextList.length} festival banner${nextList.length === 1 ? '' : 's'}` });
    } catch (e) {
      setBannerMsg({ k: 'error', t: (e as Error).message });
    }
  }

  function addBannerImage(url: string) {
    if (!url || bannerImages.includes(url)) return;
    const next = [...bannerImages, url];
    setBannerImages(next);
    void saveBanners(next);
  }

  function moveBannerImage(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= bannerImages.length) return;
    const next = [...bannerImages];
    [next[idx], next[target]] = [next[target], next[idx]];
    setBannerImages(next);
    void saveBanners(next);
  }

  function removeBannerImage(idx: number) {
    const next = bannerImages.filter((_, i) => i !== idx);
    setBannerImages(next);
    void saveBanners(next);
  }

  function resetForm() {
    setEditingId(null);
    setKey('');
    setLabel('');
    setGreeting('');
    setImageUrl('');
    setSortOrder(0);
    setIsActive(true);
    setErr('');
  }

  function startEdit(g: GreetingRow) {
    setEditingId(g.id);
    setKey(g.key);
    setLabel(g.label);
    setGreeting(g.greeting);
    setImageUrl(g.imageUrl ?? '');
    setSortOrder(g.sortOrder);
    setIsActive(g.isActive);
    setErr('');
    setOk('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    setBusy(true);
    try {
      const payload = {
        key: key.trim().toLowerCase(),
        label: label.trim(),
        greeting: greeting.trim(),
        imageUrl: imageUrl.trim() || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      if (editingId) {
        await api(`admin/greetings/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setOk('Template updated.');
      } else {
        await api('admin/greetings', { method: 'POST', body: JSON.stringify(payload) });
        setOk('Template created.');
      }
      resetForm();
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function del(g: GreetingRow) {
    if (!confirm(`Delete greeting template "${g.label}"?`)) return;
    setErr('');
    setOk('');
    try {
      await api(`admin/greetings/${g.id}`, { method: 'DELETE' });
      if (editingId === g.id) resetForm();
      setOk('Template deleted.');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Greeting Templates" sub="Festival greeting card templates & dynamic banner slider shown in the mobile app's Festival section." />
      <Card className="mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Festival Page Banner Slider ({bannerImages.length}/10 active)
            </h2>
            <p className="text-xs text-muted">
              Upload or pick dynamic banner images for the top of the Festival / Greeting Card Studio page in the app.
            </p>
          </div>
          {bannerMsg && (
            <span className={`text-xs font-medium ${bannerMsg.k === 'ok' ? 'text-emerald-600' : 'text-red-600'}`}>
              {bannerMsg.t}
            </span>
          )}
        </div>
        <div className="mb-3">
          <ImagePicker
            value=""
            ratioHint="Recommended ratio: 16:9 landscape banner (1280×720 px)"
            onChoose={(img) => addBannerImage(img.cdnUrl)}
            onClear={() => {}}
          />
        </div>
        {bannerImages.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {bannerImages.map((url, idx) => (
              <div key={`${url}-${idx}`} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-page p-2">
                <img src={imagePreviewUrl(url)} alt={`Banner ${idx + 1}`} className="h-12 w-20 rounded object-cover" />
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveBannerImage(idx, -1)} disabled={idx === 0} className="rounded p-1 text-muted hover:bg-white disabled:opacity-30" title="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => moveBannerImage(idx, 1)} disabled={idx === bannerImages.length - 1} className="rounded p-1 text-muted hover:bg-white disabled:opacity-30" title="Move down">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => removeBannerImage(idx)} className="rounded p-1 text-red-600 hover:bg-white" title="Remove">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{editingId ? 'Edit template' : 'New template'}</h2>
            {editingId && (
              <button type="button" onClick={resetForm} className={engBtnGhost}>
                <X className="h-4 w-4" /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={save} className="space-y-4">
            <Field label="Template key" hint="Short unique identifier, e.g. rath, durga, nuakhai.">
              <input className={engInput} value={key} onChange={(e) => setKey(e.target.value)} maxLength={40} placeholder="rath" required />
            </Field>
            <Field label="Festival tab label">
              <input className={engInput} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder="ରଥ ଯାତ୍ରା" required />
            </Field>
            <Field label="Greeting text" hint="Use {name} where the user's name should appear.">
              <textarea rows={2} className={engInput} value={greeting} onChange={(e) => setGreeting(e.target.value)} maxLength={200} placeholder="ରଥଯାତ୍ରାର ଶୁଭକାମନା — {name}" required />
            </Field>
            <Field label="Card background image" hint="Upload or pick a festival background photo for this Shubhechha Card.">
              <ImagePicker
                value={imageUrl || null}
                ratioHint="Recommended ratio: 4:5 portrait (1080×1350 px) or 1:1 square (1080×1080 px)"
                onChoose={(img) => setImageUrl(img.cdnUrl)}
                onClear={() => setImageUrl('')}
              />
            </Field>
            <Field label="Display order">
              <input type="number" min={0} className={engInput} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
            </Field>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-amber" />
              Active in mobile app
            </label>
            {err && <Notice kind="error">{err}</Notice>}
            {ok && <Notice kind="ok">{ok}</Notice>}
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create template'}
            </button>
          </form>
        </Card>

        <Card className="overflow-x-auto lg:col-span-2">
          {error ? (
            <div className="p-5"><Notice kind="error">{error}</Notice></div>
          ) : loading && !data ? (
            <table className="w-full">
              <thead><tr><th className={stickyTh}>Order</th><th className={stickyTh}>Festival</th><th className={stickyTh}>Greeting</th><th className={stickyTh}>Status</th><th className={`${stickyTh} text-right`}>Actions</th></tr></thead>
              <tbody><TableSkeleton cols={5} /></tbody>
            </table>
          ) : !data?.items.length ? (
            <EmptyState icon={<Sparkle className="h-6 w-6" />} title="No custom templates yet" hint="Add a template and set it active to show it in the mobile app." />
          ) : (
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Order</th>
                  <th className={stickyTh}>Festival</th>
                  <th className={stickyTh}>Greeting</th>
                  <th className={stickyTh}>Status</th>
                  <th className={`${stickyTh} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((g) => (
                  <tr key={g.id} className="border-t border-line hover:bg-subtle/40">
                    <td className={`${td} tabular-nums text-muted`}>{g.sortOrder}</td>
                    <td className={td}>
                      <div className="flex items-center gap-2.5">
                        {g.imageUrl && (
                          <img
                            src={imagePreviewUrl(g.imageUrl)}
                            alt={g.label}
                            className="h-9 w-12 shrink-0 rounded object-cover"
                          />
                        )}
                        <div>
                          <div className="font-medium text-ink">{g.label}</div>
                          <div className="font-mono text-xs text-placeholder">{g.key}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`${td} max-w-[260px] truncate`}>{g.greeting}</td>
                    <td className={td}><Status value={g.isActive ? 'active' : 'inactive'} /></td>
                    <td className={`${td} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <IconAction label="Edit template" onClick={() => startEdit(g)}><Pencil className="h-4 w-4" /></IconAction>
                        <IconAction label="Delete template" tone="danger" onClick={() => del(g)}><Trash2 className="h-4 w-4" /></IconAction>
                      </div>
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
