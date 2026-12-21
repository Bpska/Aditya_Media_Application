'use client';
import T from '@/components/T';
import { useEffect, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { clientGet } from '@/lib/api';
import { useSiteLang } from '@/components/LanguageProvider';

type Village = {
  id: string;
  name: string;
  district: string;
  pin: string | null;
  block: string | null;
  policeStation: string | null;
};

export default function VillagesPage() {
  const { t } = useSiteLang();
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Village[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const q = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
      const res = await clientGet<{ items: Village[] }>(`/villages?limit=50${q}`);
      setItems(res?.items ?? []);
      setLoading(false);
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl"><T k="Odisha Village Directory" /></h1>
          <p className="mt-1 text-sm text-muted"><T k="Search Odisha villages by name, PIN code, district, or police station." /></p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-placeholder" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Search village, PIN or district…")}
            className="w-full rounded-md border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-amber focus:ring-2 focus:ring-amber-50"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-line bg-white p-5" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-12 text-center shadow-sm">
          <MapPin className="mx-auto h-8 w-8 text-amber" />
          <p className="mt-3 text-base font-semibold text-ink"><T k="No matching villages found" /></p>
          <p className="mt-1 text-sm text-muted"><T k="Try searching another village name, district, or 6-digit PIN code." /></p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((v) => (
            <div key={v.id} className="rounded-xl border border-line bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">{v.name}</h2>
                {v.pin && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-text">
                    {v.pin}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-brown">{v.district}</p>
              <p className="mt-2 text-xs text-muted">
                {[v.block ? `${t('Block')}: ${v.block}` : null, v.policeStation ? `${t('Police station')}: ${v.policeStation}` : null]
                  .filter(Boolean)
                  .join(' · ') || t('Odisha')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
