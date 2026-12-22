'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bold, Heading2, List, Link2 } from 'lucide-react';
import { card, inputBase, btnPrimary, btnGhost, Field, StickyActionBar, FieldError } from './admin-ui';
import { api } from '@/lib/client';
import { ImagePicker } from './ImageLibrary';

type Cat = { id: string; slug: string; nameEn: string; isActive?: boolean };
export type ArticleInput = {
  id?: string; title: string; slug: string; summary: string; body: string; language: string;
  categoryId: string; status: string; kind: 'blog' | 'post'; isBreaking: boolean; coverMediaId?: string | null; coverMedia?: { cdnUrl: string | null } | null;
};
const blank: ArticleInput = { title: '', slug: '', summary: '', body: '', language: 'od', categoryId: '', kind: 'blog', status: 'draft', isBreaking: false };
const LANGS = [{ v: 'od', l: 'Odia' }, { v: 'en', l: 'English' }, { v: 'hi', l: 'Hindi' }];

const slugify = (t: string) => {
  const s = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return s.length >= 3 ? s : `post-${Date.now().toString(36)}`;
};

export default function ArticleForm({ initial }: { initial?: Partial<ArticleInput> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryKind = searchParams.get('kind');
  const defaultKind: 'blog' | 'post' =
    initial?.kind ?? (queryKind === 'post' ? 'post' : 'blog');
  const [f, setF] = useState<ArticleInput>({ ...blank, kind: defaultKind, ...initial });
  const [cats, setCats] = useState<Cat[]>([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ k: 'error' | 'ok'; t: string } | null>(null);
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug);
  const set = <K extends keyof ArticleInput>(k: K, v: ArticleInput[K]) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    api<Cat[]>('admin/categories')
      .then((c) => {
        setCats(c);
        setF((p) => (p.categoryId || !c[0] ? p : { ...p, categoryId: c[0].id }));
      })
      .catch((e) => setBanner({ k: 'error', t: e.message }));
  }, []);
  useEffect(() => { if (!slugTouched && f.title) set('slug', slugify(f.title)); }, [f.title, slugTouched]);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!f.title.trim()) next.title = 'Title is required.';
    if (!f.body.trim()) next.body = 'Body is required.';
    if (!f.categoryId) next.category = 'Choose a category.';
    if (!/^[a-z0-9-]+$/.test(f.slug)) next.slug = 'Only lowercase letters, numbers and dashes.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save(status?: string) {
    if (!validate()) { setBanner({ k: 'error', t: 'Fix the highlighted fields before saving.' }); return; }
    setBusy(true); setBanner(null);
    const payload = { title: f.title, slug: f.slug, summary: f.summary || undefined, body: f.body, language: f.language, categoryId: f.categoryId, kind: f.kind, coverMediaId: f.coverMediaId ?? null, status: status ?? f.status, isBreaking: f.isBreaking };
    try {
      if (f.id) await api(`articles/${f.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      else await api('articles', { method: 'POST', body: JSON.stringify(payload) });
      router.push('/articles'); router.refresh();
    } catch (e) {
      setBanner({ k: 'error', t: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const insert = (a: string, b = '') => {
    const el = document.getElementById('body') as HTMLTextAreaElement | null;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    set('body', value.slice(0, s) + a + value.slice(s, e) + b + value.slice(e));
  };
  const tb = 'inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50';

  return (
    <div className="pb-4">
      {banner && (
        <div
          role={banner.k === 'error' ? 'alert' : 'status'}
          className={`mb-4 rounded-md border px-4 py-2.5 text-sm ${banner.k === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}
        >
          {banner.t}
        </div>
      )}
      <div className="grid grid-cols-3 gap-6 max-[1100px]:grid-cols-1">
        <section className={`${card} col-span-2 space-y-5 p-6 max-[1100px]:col-span-1`}>
          <Field label="Title" error={errors.title}>
            <input className={`${inputBase} text-base`} name="title" value={f.title} onChange={(e) => set('title', e.target.value)} lang={f.language} />
          </Field>
          <Field label="Summary" hint="Shown in the feed card, under the title.">
            <textarea className={inputBase} rows={2} value={f.summary} onChange={(e) => set('summary', e.target.value)} lang={f.language} />
          </Field>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Body</span>
              <div className="flex gap-1.5">
                <button type="button" className={tb} onClick={() => insert('**', '**')}><Bold size={12} aria-hidden /> Bold</button>
                <button type="button" className={tb} onClick={() => insert('## ')}><Heading2 size={12} aria-hidden /> Heading</button>
                <button type="button" className={tb} onClick={() => insert('- ')}><List size={12} aria-hidden /> List</button>
                <button type="button" className={tb} onClick={() => insert('[', '](https://)')}><Link2 size={12} aria-hidden /> Link</button>
              </div>
            </div>
            <textarea id="body" className={`${inputBase} font-sans leading-relaxed`} rows={16} value={f.body} onChange={(e) => set('body', e.target.value)} lang={f.language} aria-label="Article body" />
            <div className="mt-1 flex items-center justify-between">
              <p className="text-xs text-slate-400">{f.body.trim().split(/\s+/).filter(Boolean).length} words. Type in Odia, English or Hindi.</p>
              <FieldError>{errors.body}</FieldError>
            </div>
          </div>
        </section>
        <div className="space-y-4">
          <section className={`${card} space-y-4 p-5`}>
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-ink">Cover image</h2>
              <ImagePicker
                value={f.coverMedia?.cdnUrl}
                ratioHint="Recommended ratio: 16:9 landscape (1280×720 px)"
                onChoose={(image) => setF((value) => ({ ...value, coverMediaId: image.id, coverMedia: { cdnUrl: image.cdnUrl } }))}
                onClear={() => setF((value) => ({ ...value, coverMediaId: null, coverMedia: null }))}
              />
            </div>
            <Field label="Feed format">
              <select className={inputBase} value={f.kind} onChange={(e) => set('kind', e.target.value as ArticleInput['kind'])}>
                <option value="blog">Blog</option>
                <option value="post">Short text or photo post</option>
              </select>
            </Field>
            <Field label="Language">
              <select className={inputBase} value={f.language} onChange={(e) => set('language', e.target.value)}>
                {LANGS.map((l) => <option key={l.v} value={l.v}>{l.l}</option>)}
              </select>
            </Field>
            <Field label="Category" error={errors.category}>
              <select className={inputBase} name="categoryId" value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                <option value="">Select a category…</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
              </select>
            </Field>
            <Field label="URL slug" hint="Letters, numbers and dashes." error={errors.slug}>
              <input className={inputBase} name="slug" value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value); }} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500" checked={f.isBreaking} onChange={(e) => set('isBreaking', e.target.checked)} />
              Breaking news
            </label>
          </section>
          <section className={`${card} space-y-1 p-5`}>
            <p className="text-sm text-slate-500">Current status</p>
            <p className="text-base font-semibold capitalize text-slate-900">{f.status}</p>
          </section>
        </div>
      </div>
      <StickyActionBar>
        <button className={btnGhost} disabled={busy} onClick={() => router.push('/articles')}>Cancel</button>
        <button className={btnGhost} disabled={busy} onClick={() => save('draft')}>Save as draft</button>
        <button className={btnPrimary} disabled={busy} onClick={() => save('published')}>{busy ? 'Saving…' : 'Publish now'}</button>
      </StickyActionBar>
    </div>
  );
}
