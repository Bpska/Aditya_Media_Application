'use client';
import { useState } from 'react';
import { Calendar, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PageHeader, Card, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field, Notice, engInput, engBtnPrimary, engBtnGhost, stickyTh, TableSkeleton, EmptyState, IconAction,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

type EventItem = {
  id: string;
  title: string;
  district: string | null;
  venue: string | null;
  startsAt: string;
  endsAt: string | null;
};

function toLocalInput(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventsPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<EventItem>('admin/events', { page });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [district, setDistrict] = useState('');
  const [venue, setVenue] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDistrict('');
    setVenue('');
    setStartsAt('');
    setEndsAt('');
    setErr('');
  }

  function startEdit(ev: EventItem) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDistrict(ev.district ?? '');
    setVenue(ev.venue ?? '');
    setStartsAt(toLocalInput(ev.startsAt));
    setEndsAt(toLocalInput(ev.endsAt));
    setErr('');
    setOk('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    if (!title.trim()) {
      setErr('Title is required.');
      return;
    }
    if (!startsAt) {
      setErr('Start date & time is required.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: title.trim(),
        district: district.trim() || undefined,
        venue: venue.trim() || undefined,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : undefined,
      };
      if (editingId) {
        await api(`admin/events/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setOk('Event updated.');
      } else {
        await api('admin/events', { method: 'POST', body: JSON.stringify(payload) });
        setOk('Event created.');
      }
      resetForm();
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function del(ev: EventItem) {
    if (!confirm(`Delete event "${ev.title}"?`)) return;
    setErr('');
    setOk('');
    try {
      await api(`admin/events/${ev.id}`, { method: 'DELETE' });
      if (editingId === ev.id) resetForm();
      setOk('Event deleted.');
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Events" sub="Jatra shows, local melas, and cultural events shown in the mobile app." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{editingId ? 'Edit event' : 'New event'}</h2>
            {editingId && (
              <button type="button" onClick={resetForm} className={engBtnGhost}>
                <X className="h-4 w-4" /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={save} className="space-y-4">
            <Field label="Title">
              <input
                className={engInput}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                placeholder="e.g. Konark Jatra Mahotsav"
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="District">
                <input
                  className={engInput}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Puri"
                />
              </Field>
              <Field label="Venue">
                <input
                  className={engInput}
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Town Hall Ground"
                />
              </Field>
            </div>
            <Field label="Starts at">
              <input
                type="datetime-local"
                className={engInput}
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                required
              />
            </Field>
            <Field label="Ends at (optional)">
              <input
                type="datetime-local"
                className={engInput}
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </Field>
            {err && <Notice kind="error">{err}</Notice>}
            {ok && <Notice kind="ok">{ok}</Notice>}
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create event'}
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
                  <th className={stickyTh}>Event</th>
                  <th className={stickyTh}>Location</th>
                  <th className={stickyTh}>Starts</th>
                  <th className={`${stickyTh} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody><TableSkeleton cols={4} /></tbody>
            </table>
          ) : !data?.items.length ? (
            <EmptyState icon={<Calendar className="h-6 w-6" />} title="No events yet" hint="Create an upcoming Jatra or community event using the form." />
          ) : (
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Event</th>
                  <th className={stickyTh}>Location</th>
                  <th className={stickyTh}>Starts</th>
                  <th className={`${stickyTh} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((ev) => (
                  <tr key={ev.id} className="border-t border-line hover:bg-subtle/50">
                    <td className={`${td} font-medium text-ink`}>{ev.title}</td>
                    <td className={td}>
                      {[ev.venue, ev.district].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className={`${td} whitespace-nowrap text-xs text-muted`}>
                      {new Date(ev.startsAt).toLocaleString()}
                      {ev.endsAt ? ` – ${new Date(ev.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                    </td>
                    <td className={`${td} text-right`}>
                      <div className="inline-flex items-center gap-1">
                        <IconAction label="Edit event" onClick={() => startEdit(ev)}>
                          <Pencil className="h-4 w-4" />
                        </IconAction>
                        <IconAction label="Delete event" tone="danger" onClick={() => del(ev)}>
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
