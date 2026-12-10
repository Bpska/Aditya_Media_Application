import Link from 'next/link';
import { Sparkles, Sun } from 'lucide-react';
import { apiGet } from '@/lib/api';

type Panchang = { tithi?: string; nakshatra?: string; sunrise?: string; sunset?: string; festival?: string };
type RasiRow = { rasi: string; prediction: string; luckyNumber?: string; luckyColor?: string; luckyStar?: string };

export default async function AstrologyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' || sp.lang === 'hi' ? sp.lang : 'od';

  const [panchang, rasis] = await Promise.all([
    apiGet<Panchang>('/astrology/panchang/today'),
    apiGet<RasiRow[]>(`/astrology/today?lang=${lang}`),
  ]);

  const rows = rasis ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Daily Panchang &amp; Rasi Phal</h1>
          <p className="mt-1 text-sm text-muted">Today&apos;s astrological guidance and Panchang timings across all 12 Rasis.</p>
        </div>
        <div className="inline-flex rounded-md border border-line bg-white p-0.5 text-xs">
          {[
            { code: 'od', label: 'ଓଡ଼ିଆ' },
            { code: 'en', label: 'English' },
            { code: 'hi', label: 'हिन्दी' },
          ].map((l) => (
            <Link
              key={l.code}
              href={`/astrology?lang=${l.code}`}
              className={`rounded px-3 py-1.5 font-medium ${
                lang === l.code ? 'bg-amber text-brown font-semibold' : 'text-muted hover:text-ink'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>

      <section className="mb-8 rounded-xl bg-brown p-6 text-white shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber">
          <Sun className="h-4 w-4" /> Today&apos;s Panchang
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-white/10 p-3.5"><p className="text-xs text-amber-100/70">Tithi</p><p className="mt-1 font-semibold">{panchang?.tithi ?? '—'}</p></div>
          <div className="rounded-lg bg-white/10 p-3.5"><p className="text-xs text-amber-100/70">Nakshatra</p><p className="mt-1 font-semibold">{panchang?.nakshatra ?? '—'}</p></div>
          <div className="rounded-lg bg-white/10 p-3.5"><p className="text-xs text-amber-100/70">Sunrise</p><p className="mt-1 font-semibold">{panchang?.sunrise ?? '—'}</p></div>
          <div className="rounded-lg bg-white/10 p-3.5"><p className="text-xs text-amber-100/70">Sunset</p><p className="mt-1 font-semibold">{panchang?.sunset ?? '—'}</p></div>
        </div>
        {panchang?.festival && (
          <p className="mt-4 rounded-lg bg-amber/20 px-3.5 py-2 text-xs font-medium text-amber-100">
            Festival: {panchang.festival}
          </p>
        )}
      </section>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-12 text-center shadow-sm">
          <Sparkles className="mx-auto h-8 w-8 text-amber" />
          <p className="mt-3 text-base font-semibold text-ink">No Rasi predictions published for today yet</p>
          <p className="mt-1 text-sm text-muted">Daily predictions published from the Admin Astrology panel will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <div key={r.rasi} className="rounded-xl border border-line bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold capitalize text-brown">{r.rasi}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink">{r.prediction}</p>
              {(r.luckyNumber || r.luckyColor || r.luckyStar) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3 text-xs text-muted">
                  {r.luckyNumber && <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-text">No: {r.luckyNumber}</span>}
                  {r.luckyColor && <span className="rounded bg-subtle px-2 py-0.5">{r.luckyColor}</span>}
                  {r.luckyStar && <span className="rounded bg-subtle px-2 py-0.5">{r.luckyStar}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
