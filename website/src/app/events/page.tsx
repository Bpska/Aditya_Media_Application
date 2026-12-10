import { Calendar, MapPin } from 'lucide-react';
import { apiGet } from '@/lib/api';

type EventItem = {
  id: string;
  title: string;
  district: string | null;
  venue: string | null;
  startsAt: string;
  endsAt: string | null;
};

export default async function EventsPage() {
  const events = (await apiGet<EventItem[]>('/engagement/events/upcoming')) ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Jatra &amp; Cultural Events</h1>
        <p className="mt-1 text-sm text-muted">Upcoming Jatra performances, regional melas, and cultural gatherings across Odisha.</p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-12 text-center shadow-sm">
          <Calendar className="mx-auto h-8 w-8 text-amber" />
          <p className="mt-3 text-base font-semibold text-ink">No upcoming events scheduled</p>
          <p className="mt-1 text-sm text-muted">Events created in the Admin Events panel will automatically appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div key={ev.id} className="rounded-xl border border-line bg-white p-5 shadow-sm">
              <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-text">
                {new Date(ev.startsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <h2 className="mt-3 text-base font-bold text-ink">{ev.title}</h2>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                <MapPin className="h-3.5 w-3.5 text-amber" />
                {[ev.venue, ev.district].filter(Boolean).join(', ') || 'Odisha'}
              </p>
              <p className="mt-2 text-xs text-placeholder">
                Starts {new Date(ev.startsAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                {ev.endsAt ? ` – ${new Date(ev.endsAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
