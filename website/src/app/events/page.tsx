import T from '@/components/T';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { getRequestLanguage } from '@/lib/request-language';
import { SITE_LOCALE, tSite } from '@/lib/i18n';

type EventItem = {
  id: string;
  title: string;
  district: string | null;
  venue: string | null;
  startsAt: string;
  endsAt: string | null;
};

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang: queryLang } = await searchParams;
  const lang = await getRequestLanguage(queryLang);
  const locale = SITE_LOCALE[lang];
  const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  const events = (await apiGet<EventItem[]>('/engagement/events/upcoming')) ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 rounded-2xl bg-gradient-to-br from-[#001B5E] via-[#002A8F] to-[#002E9E] p-6 text-white shadow-md sm:p-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#00BAF2]">
          <Calendar className="h-4 w-4" /><T k="Cultural Calendar" />
        </span>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl"><T k="Jatra & Cultural Events" /></h1>
        <p className="mt-1.5 max-w-2xl text-sm text-sky-100/85">
          <T k="Upcoming Jatra stage performances, regional melas, and cultural gatherings across Odisha." />
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-12 text-center shadow-xs">
          <Calendar className="mx-auto h-9 w-9 text-[#00BAF2]" />
          <p className="mt-3 text-base font-bold text-ink"><T k="No upcoming events scheduled" /></p>
          <p className="mt-1 text-sm text-muted"><T k="Events published from the Admin Events panel will appear here." /></p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => {
            const start = new Date(ev.startsAt);
            return (
              <div key={ev.id} className="editorial-card flex gap-4 p-5">
                <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#EAF4FF] text-[#002E9E]">
                  <span className="text-[11px] font-bold uppercase">
                    {start.toLocaleDateString(locale, { month: 'short', timeZone: 'Asia/Kolkata' })}
                  </span>
                  <span className="text-xl font-extrabold leading-tight">{start.toLocaleDateString(locale, { day: 'numeric', timeZone: 'Asia/Kolkata' })}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-ink">{ev.title}</h2>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00BAF2]" />
                    <span>{[ev.venue, ev.district].filter(Boolean).join(', ') || tSite(lang, 'Odisha')}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-placeholder">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    {timeFormat.format(start)}
                    {ev.endsAt ? ` – ${timeFormat.format(new Date(ev.endsAt))}` : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
