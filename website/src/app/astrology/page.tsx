import T from '@/components/T';
import Link from 'next/link';
import { Sun } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { getRequestLanguage } from '@/lib/request-language';
import { tSite } from '@/lib/i18n';

type Panchang = { tithi?: string; nakshatra?: string; sunrise?: string; sunset?: string; festival?: string };
type RasiRow = { rasi: string; prediction: string; luckyNumber?: string; luckyColor?: string; luckyStar?: string };

const RASI_SIGNS = [
  { key: 'Mesha', odia: 'ମେଷ', english: 'Aries', idx: 0 },
  { key: 'Vrishabha', odia: 'ବୃଷ', english: 'Taurus', idx: 1 },
  { key: 'Mithuna', odia: 'ମିଥୁନ', english: 'Gemini', idx: 2 },
  { key: 'Karkata', odia: 'କର୍କଟ', english: 'Cancer', idx: 3 },
  { key: 'Simha', odia: 'ସିଂହ', english: 'Leo', idx: 4 },
  { key: 'Kanya', odia: 'କନ୍ୟା', english: 'Virgo', idx: 5 },
  { key: 'Tula', odia: 'ତୁଳା', english: 'Libra', idx: 6 },
  { key: 'Vrischika', odia: 'ବୃଶ୍ଚିକ', english: 'Scorpio', idx: 7 },
  { key: 'Dhanu', odia: 'ଧନୁ', english: 'Sagittarius', idx: 8 },
  { key: 'Makara', odia: 'ମକର', english: 'Capricorn', idx: 9 },
  { key: 'Kumbha', odia: 'କୁମ୍ଭ', english: 'Aquarius', idx: 10 },
  { key: 'Meena', odia: 'ମୀନ', english: 'Pisces', idx: 11 },
];

function findSignIndex(rasi: string): number {
  const n = rasi.trim().toLowerCase();
  const found = RASI_SIGNS.find(
    (s) => s.key.toLowerCase() === n || s.english.toLowerCase() === n || s.odia === rasi.trim(),
  );
  return found ? found.idx : 0;
}

export default async function AstrologyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang: queryLang } = await searchParams;
  const lang = await getRequestLanguage(queryLang);

  const [panchang, rasis] = await Promise.all([
    apiGet<Panchang>('/astrology/panchang/today'),
    apiGet<RasiRow[]>(`/astrology/today?lang=${lang}`),
  ]);

  const rows = rasis ?? [];
  const byKey = new Map(rows.map((r) => [findSignIndex(r.rasi), r]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl"><T k="Daily Panchang & 12 Rasi Phal" /></h1>
          <p className="mt-1 text-sm text-muted"><T k="Authentic Vedic Rasi medallions, daily predictions, and Panchang timings." /></p>
        </div>
        <div className="inline-flex rounded-lg border border-line bg-white p-1 text-xs shadow-2xs">
          {[
            { code: 'od', label: 'ଓଡ଼ିଆ' },
            { code: 'en', label: 'English' },
            { code: 'hi', label: 'हिन्दी' },
          ].map((l) => (
            <Link
              key={l.code}
              href={`/astrology?lang=${l.code}`}
              className={`rounded-md px-3 py-1.5 font-semibold ${
                lang === l.code
                  ? 'bg-gradient-to-r from-[#00BAF2] to-[#002E9E] text-white'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>

      <section className="mb-8 rounded-2xl border border-[#00BAF2]/25 bg-gradient-to-br from-[#001B5E] to-[#002E9E] p-6 text-white shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#00BAF2]">
          <Sun className="h-4 w-4" /><T k="Today's Panchang" />
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 p-3.5"><p className="text-xs text-sky-200/75"><T k="Tithi" /></p><p className="mt-1 font-semibold">{panchang?.tithi ?? '—'}</p></div>
          <div className="rounded-xl bg-white/10 p-3.5"><p className="text-xs text-sky-200/75"><T k="Nakshatra" /></p><p className="mt-1 font-semibold">{panchang?.nakshatra ?? '—'}</p></div>
          <div className="rounded-xl bg-white/10 p-3.5"><p className="text-xs text-sky-200/75"><T k="Sunrise" /></p><p className="mt-1 font-semibold">{panchang?.sunrise ?? '—'}</p></div>
          <div className="rounded-xl bg-white/10 p-3.5"><p className="text-xs text-sky-200/75"><T k="Sunset" /></p><p className="mt-1 font-semibold">{panchang?.sunset ?? '—'}</p></div>
        </div>
        {panchang?.festival && (
          <p className="mt-4 rounded-xl bg-[#00BAF2]/20 px-3.5 py-2 text-xs font-medium text-sky-100">
            <T k="Festival:" />{' '}{panchang.festival}
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RASI_SIGNS.map((sign) => {
          const row = byKey.get(sign.idx);
          return (
            <div key={sign.key} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition-colors hover:border-amber">
              <div className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/rasi/rasi_${sign.idx}.png`}
                  alt=""
                  width={52}
                  height={52}
                  className="h-13 w-13 shrink-0 rounded-full border border-line object-cover shadow-xs"
                />
                <div>
                  <h3 className="text-base font-bold text-brown">
                    {lang === 'od' ? sign.odia : tSite(lang, sign.english)}
                  </h3>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">
                {row?.prediction ?? tSite(lang, 'Check the Aditya Media Android app or refresh shortly for today’s updated Vedic prediction.')}
              </p>
              {(row?.luckyNumber || row?.luckyColor || row?.luckyStar) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3 text-xs text-muted">
                  {row.luckyNumber && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-text"><T k="Lucky No:" />{' '}{row.luckyNumber}</span>}
                  {row.luckyColor && <span className="rounded-full bg-subtle px-2.5 py-0.5">{row.luckyColor}</span>}
                  {row.luckyStar && <span className="rounded-full bg-subtle px-2.5 py-0.5">{row.luckyStar}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
