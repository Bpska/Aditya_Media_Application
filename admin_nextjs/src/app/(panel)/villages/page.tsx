'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  Search, MapPin, Pencil, Trash2, Plus, X, Check, Inbox, ClipboardList, ListTree,
} from 'lucide-react';
import { PageHeader, Card, Empty } from '@/components/ui';
import Pager from '@/components/Pager';
import { useList } from '@/lib/useList';
import { useUrlSearch } from '@/lib/useUrlSearch';
import { api } from '@/lib/client';

type Village = {
  id: string;
  name: string;
  district: string;
  pin: string | null;
  policeStation: string | null;
  block: string | null;
};
type Correction = {
  id: string;
  villageId: string;
  field: 'name' | 'pin' | 'policeStation' | 'block' | 'district';
  suggested: string;
  note: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  village: Village;
};

const FIELD_LABEL: Record<Correction['field'], string> = {
  name: 'Village name',
  pin: 'PIN code',
  policeStation: 'Police station',
  block: 'Block',
  district: 'District',
};

const DASH = '—';
const ARROW = '→';
const DOT = '·';
const QUOTE = '"';

const blank = { name: '', district: '', pin: '', policeStation: '', block: '' };

// ---- local styling (spec: slate backbone, amber-500 focus, slate-600 labels) ----
const inputCls =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-amber-500 focus:ring-4 focus:ring-amber-100';
const label = 'block text-sm font-medium text-slate-600';
const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60';
const btnGhost =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';
const iconBtn =
  'inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900';
const iconBtnDanger = 'inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600';
const th = 'whitespace-nowrap bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500';
const td = 'px-4 py-3 text-sm text-slate-900';
const tabBtn = (active: boolean) =>
  `inline-flex items-center gap-2 border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
    active ? 'border-amber-500 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-900'
  }`;

function SkeletonRows({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b border-slate-200 last:border-0">
          {Array.from({ length: cols }).map((__, j) => (
            <td key={j} className={td}>
              <div className="h-4 w-full max-w-[160px] animate-pulse rounded bg-slate-100" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function Directory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('');
  const [policeStation, setPoliceStation] = useState('');
  useUrlSearch(setSearch, setPage);
  // The public search endpoint (villages.controller.ts) supports real server-side
  // pagination plus district / policeStation / full-text filters -- the admin CRUD
  // endpoint (admin/villages) only supports free-text `search`, so this table reads
  // from `villages` and writes through `admin/villages`.
  const { data, error, loading, reload } = useList<Village>('villages', {
    page,
    limit: 20,
    search: search || undefined,
    district: district || undefined,
    policeStation: policeStation || undefined,
  });

  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const openNew = () => { setEditId(null); setF(blank); setErr(''); setOpen(true); };
  const openEdit = (v: Village) => {
    setEditId(v.id);
    setF({ name: v.name, district: v.district, pin: v.pin ?? '', policeStation: v.policeStation ?? '', block: v.block ?? '' });
    setErr(''); setOpen(true);
  };

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const body = JSON.stringify({
      name: f.name, district: f.district,
      pin: f.pin || undefined, policeStation: f.policeStation || undefined, block: f.block || undefined,
    });
    try {
      if (editId) await api(`admin/villages/${editId}`, { method: 'PATCH', body });
      else await api('admin/villages', { method: 'POST', body });
      setOpen(false); reload();
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }

  async function del(v: Village) {
    if (!confirm(`Delete ${v.name}? Users living here will be unlinked.`)) return;
    try { await api(`admin/villages/${v.id}`, { method: 'DELETE' }); reload(); }
    catch (e) { alert((e as Error).message); }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
          <input className={`${inputCls} pl-9`} placeholder="Search name or PIN"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search villages" />
        </div>
        <input className={`${inputCls} max-w-[180px]`} placeholder="Filter by district"
          value={district} onChange={(e) => { setDistrict(e.target.value); setPage(1); }} aria-label="Filter by district" />
        <input className={`${inputCls} max-w-[200px]`} placeholder="Filter by police station"
          value={policeStation} onChange={(e) => { setPoliceStation(e.target.value); setPage(1); }} aria-label="Filter by police station" />
        <button className={`${btnPrimary} ml-auto`} onClick={openNew}><Plus size={16} aria-hidden /> Add village</button>
      </div>

      <Card className="overflow-hidden border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className={th}>Village</th>
                <th className={th}>District</th>
                <th className={th}>Block</th>
                <th className={th}>PIN</th>
                <th className={th}>Police station</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-red-600" role="alert">{error}</td></tr>
              ) : loading && !data ? (
                <SkeletonRows cols={6} />
              ) : !data?.items.length ? (
                <tr><td colSpan={6}><Empty text="No villages match these filters." /></td></tr>
              ) : (
                data.items.map((v) => (
                  <tr key={v.id} className="border-b border-slate-200 last:border-0 hover:bg-slate-50">
                    <td className={`${td} font-medium`}>{v.name}</td>
                    <td className={td}>{v.district}</td>
                    <td className={td}>{v.block ?? DASH}</td>
                    <td className={td}>{v.pin ?? DASH}</td>
                    <td className={td}>{v.policeStation ?? DASH}</td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <button className={iconBtn} onClick={() => openEdit(v)} aria-label={`Edit ${v.name}`}><Pencil size={15} aria-hidden /></button>
                        <button className={iconBtnDanger} onClick={() => del(v)} aria-label={`Delete ${v.name}`}><Trash2 size={15} aria-hidden /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>

      {open && (
        <div className="fixed inset-0 z-30 flex items-stretch justify-end bg-slate-900/30" onClick={() => setOpen(false)}>
          <div className="liquid-glass flex w-full max-w-md flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">{editId ? 'Edit village' : 'Add village'}</h2>
              <button className={iconBtn} onClick={() => setOpen(false)} aria-label="Close"><X size={16} aria-hidden /></button>
            </div>
            <form id="village-form" onSubmit={save} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <label className={label}>Name
                <input className={`${inputCls} mt-1.5`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
              </label>
              <label className={label}>District
                <input className={`${inputCls} mt-1.5`} value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} required />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>PIN
                  <input className={`${inputCls} mt-1.5`} value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value })} inputMode="numeric" />
                </label>
                <label className={label}>Block
                  <input className={`${inputCls} mt-1.5`} value={f.block} onChange={(e) => setF({ ...f, block: e.target.value })} />
                </label>
              </div>
              <label className={label}>Police station
                <input className={`${inputCls} mt-1.5`} value={f.policeStation} onChange={(e) => setF({ ...f, policeStation: e.target.value })} />
              </label>
              {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            </form>
            <div className="flex gap-2 border-t border-slate-200 bg-white px-5 py-4">
              <button type="submit" form="village-form" className={`${btnPrimary} flex-1`} disabled={busy}>{editId ? 'Save changes' : 'Add village'}</button>
              <button type="button" className={btnGhost} onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DiffValue({ value, tone }: { value: string; tone: 'before' | 'after' }) {
  return (
    <span className={`inline-block rounded px-2 py-1 text-sm ${tone === 'before' ? 'bg-red-50 text-red-700 line-through decoration-red-300' : 'bg-emerald-50 text-emerald-700 font-medium'}`}>
      {value || DASH}
    </span>
  );
}

function Corrections({ onCount }: { onCount: (n: number) => void }) {
  const [items, setItems] = useState<Correction[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const rows = await api<Correction[]>('villages/corrections/pending');
      setItems(rows); onCount(rows.length);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [onCount]);
  useEffect(() => { load(); }, [load]);

  async function act(c: Correction, decision: 'approve' | 'reject') {
    setBusyId(c.id);
    try {
      await api(`villages/corrections/${c.id}/${decision}`, { method: 'PATCH' });
      setItems((prev) => {
        const next = (prev ?? []).filter((i) => i.id !== c.id);
        onCount(next.length);
        return next;
      });
    } catch (e) { alert((e as Error).message); }
    finally { setBusyId(null); }
  }

  if (error) return <p role="alert" className="px-1 py-8 text-sm text-red-600">{error}</p>;
  if (loading && !items) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-md border border-slate-200 bg-slate-50" />)}
      </div>
    );
  }
  if (!items?.length) {
    return (
      <Card className="border-slate-200 py-14 text-center">
        <Inbox size={28} className="mx-auto mb-3 text-slate-300" aria-hidden />
        <p className="text-sm font-medium text-slate-900">No corrections waiting for review</p>
        <p className="mt-1 text-sm text-slate-500">User-submitted village corrections from the app will appear here.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((c) => (
        <Card key={c.id} className="border-slate-200 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <MapPin size={15} className="text-slate-400" aria-hidden /> {c.village.name}
                <span className="font-normal text-slate-400">{DOT} {c.village.district}</span>
              </div>
              <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">{FIELD_LABEL[c.field]}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <DiffValue value={String((c.village as unknown as Record<string, string | null>)[c.field] ?? '')} tone="before" />
                <span className="text-slate-400">{ARROW}</span>
                <DiffValue value={c.suggested} tone="after" />
              </div>
              {c.note && <p className="mt-2 text-sm text-slate-600">{QUOTE}{c.note}{QUOTE}</p>}
              <p className="mt-2 text-xs text-slate-400">Submitted {new Date(c.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button className={`${btnGhost} border-red-200 text-red-600 hover:bg-red-50`} disabled={busyId === c.id} onClick={() => act(c, 'reject')}>
                <X size={15} aria-hidden /> Reject
              </button>
              <button className={btnPrimary} disabled={busyId === c.id} onClick={() => act(c, 'approve')}>
                <Check size={15} aria-hidden /> Approve
              </button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export default function Villages() {
  const [tab, setTab] = useState<'directory' | 'corrections'>('directory');
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  return (
    <>
      <PageHeader title="Villages" sub="Village directory and user-submitted correction review" />
      <div className="mb-5 flex gap-6 border-b border-slate-200">
        <button className={tabBtn(tab === 'directory')} onClick={() => setTab('directory')}>
          <ListTree size={15} aria-hidden /> Directory
        </button>
        <button className={tabBtn(tab === 'corrections')} onClick={() => setTab('corrections')}>
          <ClipboardList size={15} aria-hidden /> Correction queue
          {!!pendingCount && (
            <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-800">
              {pendingCount}
            </span>
          )}
        </button>
      </div>
      {tab === 'directory' ? <Directory /> : <Corrections onCount={setPendingCount} />}
    </>
  );
}
