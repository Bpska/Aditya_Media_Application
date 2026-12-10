'use client';
import { useState } from 'react';
import { BadgeCheck, Pencil, Plus, Search, Trash2, Tv, X } from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engInput, engBtnPrimary, engBtnGhost, stickyTh, TableSkeleton, EmptyState, IconAction,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { useUrlSearch } from '@/lib/useUrlSearch';
import { api } from '@/lib/client';

type TroupeItem = {
  id: string;
  name: string;
  district: string | null;
  avatarUrl: string | null;
  isVerified: boolean;
  _count?: { shorts: number; follows: number };
};

export default function TroupesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  useUrlSearch(setSearch, setPage);
  const { data, error, loading, reload } = useList<TroupeItem>('admin/troupes', { page, search });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [district, setDistrict] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  function resetForm() {
    setEditingId(null);
    setName('');
    setDistrict('');
    setAvatarUrl('');
    setIsVerified(false);
    setErr('');
  }

  function startEdit(t: TroupeItem) {
    setEditingId(t.id);
    setName(t.name);
    setDistrict(t.district ?? '');
    setAvatarUrl(t.avatarUrl ?? '');
    setIsVerified(Boolean(t.isVerified));
    setErr('');
    setOk('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    if (!name.trim()) {
      setErr('Troupe name is required.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        district: district.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
        isVerified,
      };
      if (editingId) {
        await api(`admin/troupes/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setOk('Troupe updated.');
      } else {
        await api('admin/troupes', { method: 'POST', body: JSON.stringify(payload) });
        setOk('Troupe created.');
      }
      resetForm();
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function del(t: TroupeItem) {
    if (!confirm(`Delete troupe "${t.name}"?`)) return;
    setErr('');
    setOk('');
    try {
      await api(`admin/troupes/${t.id}`, { method: 'DELETE' });
      if (editingId === t.id) resetForm();
      setOk('Troupe deleted.');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Troupes" sub="Manage Jatra parties and verified creator troupes for Shorts." />
      <div className="mb-4 flex items-center gap-2">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-placeholder" />
          <input
            className={`${engInput} pl-9`}
            placeholder="Search troupes…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{editingId ? 'Edit troupe' : 'New troupe'}</h2>
            {editingId && (
              <button type="button" onClick={resetForm} className={engBtnGhost}>
                <X className="h-4 w-4" /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={save} className="space-y-4">
            <Field label="Troupe name">
              <input
                className={engInput}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={150}
                placeholder="e.g. Kalinga Gananatya"
                required
              />
            </Field>
            <Field label="District">
              <input
                className={engInput}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Cuttack"
              />
            </Field>
            <Field label="Avatar URL (optional)">
              <input
                className={engInput}
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
              />
            </Field>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="h-4 w-4 accent-amber"
              />
              Verified troupe badge
            </label>
            {err && <Notice kind="error">{err}</Notice>}
            {ok && <Notice kind="ok">{ok}</Notice>}
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create troupe'}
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
                  <th className={stickyTh}>Troupe</th>
                  <th className={stickyTh}>District</th>
                  <th className={stickyTh}>Status</th>
                  <th className={`${stickyTh} text-right`}>Shorts</th>
                  <th className={`${stickyTh} text-right`}>Followers</th>
                  <th className={`${stickyTh} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody><TableSkeleton cols={6} /></tbody>
            </table>
          ) : !data?.items.length ? (
            <EmptyState icon={<Tv className="h-6 w-6" />} title="No troupes yet" hint="Add a Jatra troupe so you can link Shorts to it." />
          ) : (
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Troupe</th>
                  <th className={stickyTh}>District</th>
                  <th className={stickyTh}>Status</th>
                  <th className={`${stickyTh} text-right`}>Shorts</th>
                  <th className={`${stickyTh} text-right`}>Followers</th>
                  <th className={`${stickyTh} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t.id} className="border-t border-line hover:bg-subtle/50">
                    <td className={`${td} font-medium text-ink`}>
                      <span className="inline-flex items-center gap-1.5">
                        {t.name}
                        {t.isVerified && <BadgeCheck className="h-4 w-4 text-amber" aria-label="Verified" />}
                      </span>
                    </td>
                    <td className={td}>{t.district ?? '—'}</td>
                    <td className={td}>
                      <Status value={t.isVerified ? 'active' : 'draft'} />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{t._count?.shorts ?? 0}</td>
                    <td className={`${td} text-right tabular-nums`}>{t._count?.follows ?? 0}</td>
                    <td className={`${td} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <IconAction label="Edit troupe" onClick={() => startEdit(t)}>
                          <Pencil className="h-4 w-4" />
                        </IconAction>
                        <IconAction label="Delete troupe" tone="danger" onClick={() => del(t)}>
                          <Trash2 className="h-4 w-4" />
                        </IconAction>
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
