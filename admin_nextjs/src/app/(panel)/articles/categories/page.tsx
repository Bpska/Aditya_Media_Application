'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pencil, Plus, Power } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { api } from '@/lib/client';
import {
  card, thSticky, td, inputBase, btnPrimary, btnGhost, StatusBadge, IconBtn,
  EmptyState, ErrorState, SkeletonRows, Modal, Field,
} from '@/components/admin-ui';

type Category = {
  id: string; slug: string; nameOd: string; nameEn: string; nameHi: string;
  sortOrder: number; isActive: boolean;
};
const blank = { slug: '', nameOd: '', nameEn: '', nameHi: '', sortOrder: 0, isActive: true };

export default function Categories() {
  const [items, setItems] = useState<Category[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState('');

  async function load() {
    setLoading(true); setError('');
    try { setItems(await api<Category[]>('admin/categories')); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  function openCreate() { setForm(blank); setErrors({}); setCreating(true); }
  function openEdit(c: Category) {
    setForm({ slug: c.slug, nameOd: c.nameOd, nameEn: c.nameEn, nameHi: c.nameHi, sortOrder: c.sortOrder, isActive: c.isActive });
    setErrors({}); setEditing(c);
  }
  function closeModal() { setCreating(false); setEditing(null); }

  function validate() {
    const next: Record<string, string> = {};
    if (!form.slug.trim() || !/^[a-z0-9-]+$/.test(form.slug)) next.slug = 'Lowercase letters, numbers and dashes only.';
    if (!form.nameEn.trim()) next.nameEn = 'English name is required.';
    if (!form.nameOd.trim()) next.nameOd = 'Odia name is required.';
    if (!form.nameHi.trim()) next.nameHi = 'Hindi name is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save() {
    if (!validate()) return;
    setBusy(true); setBanner('');
    try {
      if (editing) await api(`categories/${editing.id}`, { method: 'PATCH', body: JSON.stringify(form) });
      else await api('categories', { method: 'POST', body: JSON.stringify(form) });
      closeModal(); load();
    } catch (e) { setBanner((e as Error).message); }
    finally { setBusy(false); }
  }

  async function toggleActive(c: Category) {
    try {
      if (c.isActive) await api(`categories/${c.id}`, { method: 'DELETE' });
      else await api(`categories/${c.id}`, { method: 'PATCH', body: JSON.stringify({ ...c }) });
      load();
    } catch (e) { alert((e as Error).message); }
  }

  const rowCount = items?.length ?? 0;
  const modalOpen = creating || !!editing;

  return (
    <>
      <PageHeader
        title="Categories"
        sub="Organise articles by topic, in all three languages"
        action={
          <div className="flex items-center gap-3">
            <Link href="/articles" className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <ArrowLeft size={16} aria-hidden /> Back to articles
            </Link>
            <button className={btnPrimary} onClick={openCreate}>
              <Plus size={16} aria-hidden /> New category
            </button>
          </div>
        }
      />
      <section className={`${card} overflow-x-auto`}>
        {error ? (
          <ErrorState message={error} />
        ) : (
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className={thSticky}>Name (English)</th>
                <th className={thSticky}>Odia</th>
                <th className={thSticky}>Hindi</th>
                <th className={thSticky}>Slug</th>
                <th className={thSticky}>Status</th>
                <th className={`${thSticky} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && !items ? (
                <SkeletonRows rows={5} cols={6} />
              ) : rowCount === 0 ? (
                <tr><td colSpan={6} className="p-0"><EmptyState title="No categories yet" hint="Create one to start organising articles." /></td></tr>
              ) : (
                items!.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className={`${td} font-medium text-slate-900`}>{c.nameEn}</td>
                    <td className={td}>{c.nameOd}</td>
                    <td className={td}>{c.nameHi}</td>
                    <td className={`${td} font-mono text-xs text-slate-500`}>{c.slug}</td>
                    <td className={td}><StatusBadge value={c.isActive ? 'active' : 'inactive'} /></td>
                    <td className={td}>
                      <div className="flex items-center justify-end gap-1">
                        <IconBtn label="Edit" onClick={() => openEdit(c)}><Pencil size={16} aria-hidden /></IconBtn>
                        <IconBtn label={c.isActive ? 'Deactivate' : 'Activate'} tone={c.isActive ? 'danger' : 'default'} onClick={() => toggleActive(c)}>
                          <Power size={16} aria-hidden />
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>

      <Modal open={modalOpen} title={editing ? 'Edit category' : 'New category'} onClose={closeModal}>
        <div className="space-y-4">
          {banner && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{banner}</p>}
          <Field label="Slug" hint="Used in URLs, e.g. jatra-news." error={errors.slug}>
            <input className={inputBase} value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
          </Field>
          <Field label="Name (English)" error={errors.nameEn}>
            <input className={inputBase} value={form.nameEn} onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))} />
          </Field>
          <Field label="Name (Odia)" error={errors.nameOd}>
            <input className={inputBase} value={form.nameOd} onChange={(e) => setForm((f) => ({ ...f, nameOd: e.target.value }))} lang="od" />
          </Field>
          <Field label="Name (Hindi)" error={errors.nameHi}>
            <input className={inputBase} value={form.nameHi} onChange={(e) => setForm((f) => ({ ...f, nameHi: e.target.value }))} lang="hi" />
          </Field>
          <Field label="Sort order" hint="Lower numbers appear first.">
            <input type="number" className={inputBase} value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
            Active
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button className={btnGhost} onClick={closeModal} disabled={busy}>Cancel</button>
            <button className={btnPrimary} onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
