'use client';
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Sparkles, Save } from 'lucide-react';
import { PageHeader, Card } from '@/components/ui';
import { LANGS } from '@/components/form';
import { api } from '@/lib/client';

const RASIS = ['Mesha', 'Vrishabha', 'Mithuna', 'Karkata', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
type Row = { prediction: string; luckyNumber: string; luckyColor: string; luckyStar: string };
const emptyRows = (): Record<string, Row> => Object.fromEntries(RASIS.map((r) => [r, { prediction: '', luckyNumber: '', luckyColor: '', luckyStar: '' }]));
const todayStr = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

const inputCls =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-amber-500 focus:ring-4 focus:ring-amber-100';
const label = 'block text-sm font-medium text-slate-600';
const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60';

type PanchangForm = { tithi: string; nakshatra: string; sunrise: string; sunset: string; festival: string };
const blankPanchang: PanchangForm = { tithi: '', nakshatra: '', sunrise: '', sunset: '', festival: '' };

function Notice({ kind, children }: { kind: 'error' | 'ok'; children: React.ReactNode }) {
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`text-sm ${kind === 'error' ? 'text-red-600' : 'text-emerald-700'}`}>{children}</p>;
}

function PanchangEditor() {
  const [date, setDate] = useState(todayStr());
  const [f, setF] = useState<PanchangForm>(blankPanchang);
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadedFromToday, setLoadedFromToday] = useState(false);

  const load = useCallback(async () => {
    setMsg(null); setLoadedFromToday(false);
    // There is no admin "get panchang by date" endpoint today -- only a public
    // "today" reader (astrology/panchang/today) and an admin upsert (PUT admin/panchang).
    // So existing values can only be preloaded when the selected date is today;
    // for any other date the form starts blank and simply saves new values.
    if (date !== todayStr()) { setF(blankPanchang); return; }
    try {
      const row = await api<{ tithi?: string; nakshatra?: string; sunrise?: string; sunset?: string; festival?: string } | null>('astrology/panchang/today');
      setF({ tithi: row?.tithi ?? '', nakshatra: row?.nakshatra ?? '', sunrise: row?.sunrise ?? '', sunset: row?.sunset ?? '', festival: row?.festival ?? '' });
      setLoadedFromToday(true);
    } catch (e) { setMsg({ k: 'error', t: (e as Error).message }); }
  }, [date]);
  useEffect(() => { load(); }, [load]);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      await api('admin/panchang', { method: 'PUT', body: JSON.stringify({ date, ...f }) });
      setMsg({ k: 'ok', t: 'Panchang saved.' });
    } catch (e) { setMsg({ k: 'error', t: (e as Error).message }); }
    finally { setBusy(false); }
  }
  const set = (k: keyof PanchangForm, v: string) => setF((p) => ({ ...p, [k]: v }));

  return (
    <Card className="border-slate-200 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <CalendarDays size={16} className="text-amber-600" aria-hidden /> Panchang
        </h2>
        <input type="date" className={`${inputCls} w-auto`} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Panchang date" />
      </div>
      {date === todayStr() && !loadedFromToday && !msg && <p className="mb-3 text-xs text-slate-500">Loading today&apos;s panchang...</p>}
      {date !== todayStr() && <p className="mb-3 text-xs text-slate-500">No admin lookup exists for past entries on this date yet -- enter and save values below.</p>}
      <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
        <label className={label}>Tithi
          <input className={`${inputCls} mt-1.5`} value={f.tithi} onChange={(e) => set('tithi', e.target.value)} />
        </label>
        <label className={label}>Nakshatra
          <input className={`${inputCls} mt-1.5`} value={f.nakshatra} onChange={(e) => set('nakshatra', e.target.value)} />
        </label>
        <label className={label}>Sunrise
          <input className={`${inputCls} mt-1.5`} value={f.sunrise} onChange={(e) => set('sunrise', e.target.value)} placeholder="06:12" />
        </label>
        <label className={label}>Sunset
          <input className={`${inputCls} mt-1.5`} value={f.sunset} onChange={(e) => set('sunset', e.target.value)} placeholder="17:45" />
        </label>
        <label className={`${label} col-span-2`}>Festival
          <input className={`${inputCls} mt-1.5`} value={f.festival} onChange={(e) => set('festival', e.target.value)} placeholder="Optional" />
        </label>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button className={btnPrimary} disabled={busy} onClick={save}><Save size={15} aria-hidden /> Save panchang</button>
        {msg && <Notice kind={msg.k}>{msg.t}</Notice>}
      </div>
    </Card>
  );
}

function RasiEditor() {
  const [date, setDate] = useState(todayStr());
  const [lang, setLang] = useState('od');
  const [rows, setRows] = useState(emptyRows());
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setMsg(null); setLoading(true);
    try {
      const list = await api<{ rasi: string; prediction: string; luckyNumber?: string; luckyColor?: string; luckyStar?: string }[]>(`admin/astrology?date=${date}&language=${lang}`);
      const next = emptyRows();
      for (const r of list) if (next[r.rasi]) next[r.rasi] = { prediction: r.prediction, luckyNumber: r.luckyNumber ?? '', luckyColor: r.luckyColor ?? '', luckyStar: r.luckyStar ?? '' };
      setRows(next);
    } catch (e) { setMsg({ k: 'error', t: (e as Error).message }); }
    finally { setLoading(false); }
  }, [date, lang]);
  useEffect(() => { load(); }, [load]);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const payload = RASIS.map((r) => ({ rasi: r, prediction: rows[r].prediction, luckyNumber: rows[r].luckyNumber || undefined, luckyColor: rows[r].luckyColor || undefined, luckyStar: rows[r].luckyStar || undefined })).filter((r) => r.prediction.trim());
      await api('admin/astrology', { method: 'PUT', body: JSON.stringify({ date, language: lang, rows: payload }) });
      setMsg({ k: 'ok', t: `Saved ${payload.length} of 12 signs.` });
    } catch (e) { setMsg({ k: 'error', t: (e as Error).message }); }
    finally { setBusy(false); }
  }
  const set = (r: string, k: keyof Row, v: string) => setRows((p) => ({ ...p, [r]: { ...p[r], [k]: v } }));
  async function previewApi() {
    setBusy(true); setMsg(null);
    try {
      const result = await api<{ rasi: string; prediction: string; source?: string; providerDate?: string }[]>('astrology/live');
      if (!result.length) {
        setMsg({ k: 'error', t: 'Open-source horoscope API returned no readings right now.' });
        return;
      }
      setRows((prev) => {
        const next = { ...prev };
        for (const row of result) {
          if (next[row.rasi]) next[row.rasi] = { ...next[row.rasi], prediction: row.prediction };
        }
        return next;
      });
      setMsg({ k: 'ok', t: `Loaded ${result.length} live readings from FreeHoroscopeAPI. Review and click Save all to publish.` });
    } catch (error) { setMsg({ k: 'error', t: (error as Error).message }); }
    finally { setBusy(false); }
  }
  const filled = RASIS.filter((r) => rows[r].prediction.trim()).length;

  return (
    <>
      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
        Published entries override the automatic English zodiac reading. Include Career:, Finance:, Love: and Health: for detailed sections.
        <a className="ml-2 underline" href="https://freehoroscopeapi.com" target="_blank" rel="noreferrer">Powered by FreeHoroscopeAPI</a>
        <button className={`${btnPrimary} ml-3`} disabled={busy} onClick={previewApi}>Sync from Open-Source Rasi API</button>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Sparkles size={16} className="text-amber-600" aria-hidden /> Rasi predictions, grouped by sign
        </h2>
        <div className="flex items-center gap-3">
          <input type="date" className={`${inputCls} w-auto`} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <select className={`${inputCls} w-auto`} value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
            {LANGS.map((l) => <option key={l.v} value={l.v}>{l.l}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 max-[1100px]:grid-cols-1">
        {RASIS.map((r) => (
          <Card key={r} className="space-y-3 border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">{r}</h3>
            <textarea className={inputCls} rows={3} lang={lang} value={rows[r].prediction} onChange={(e) => set(r, 'prediction', e.target.value)} aria-label={`${r} prediction`} placeholder={loading ? 'Loading...' : 'Prediction text'} />
            <div className="grid grid-cols-3 gap-2">
              <input className={inputCls} placeholder="Lucky number" value={rows[r].luckyNumber} onChange={(e) => set(r, 'luckyNumber', e.target.value)} />
              <input className={inputCls} placeholder="Lucky colour" value={rows[r].luckyColor} onChange={(e) => set(r, 'luckyColor', e.target.value)} />
              <input className={inputCls} placeholder="Lucky star" value={rows[r].luckyStar} onChange={(e) => set(r, 'luckyStar', e.target.value)} />
            </div>
          </Card>
        ))}
      </div>
      <div className="sticky bottom-0 mt-6 flex items-center gap-4 border-t border-slate-200 bg-[#FAFAF9] py-4">
        <button className={btnPrimary} disabled={busy} onClick={save}><Save size={15} aria-hidden /> Save all</button>
        <span className="text-sm text-slate-500">{filled} of 12 filled</span>
        {msg && <Notice kind={msg.k}>{msg.t}</Notice>}
      </div>
    </>
  );
}

export default function Astrology() {
  return (
    <>
      <PageHeader title="Rasi & Panchang" sub="Daily panchang and per-sign predictions, by date and language" />
      <div className="space-y-6">
        <PanchangEditor />
        <RasiEditor />
      </div>
    </>
  );
}
