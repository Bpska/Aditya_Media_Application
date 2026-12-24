'use client';
import { useState } from 'react';
import { Calendar, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PageHeader, Card, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field,
  Notice,
  engInput,
  engBtnPrimary,
  engBtnGhost,
  stickyTh,
  TableSkeleton,
  EmptyState,
  IconAction,
} from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';

type EventItem = {
  id: string;
  title: string;
  category?: string;
  description?: string | null;
  district: string | null;
  venue: string | null;
  startsAt: string;
  endsAt: string | null;
};

const PRESET_CATEGORIES = [
  'Jatra Event',
  'Cultural Program',
  'Audition / Casting',
  'Health Camp',
  'Festival / Mela',
  'Custom Event',
];

function toLocalInput(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventsPage() {
  const [page, setPage] = useState(1);
  const [catFilter, setCatFilter] = useState('All');
  const { data, error, loading, reload } = useList<EventItem>('admin/events', { page });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categoryChoice, setCategoryChoice] = useState('Jatra Event');
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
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
    setCategoryChoice('Jatra Event');
    setCustomCategory('');
    setDescription('');
    setDistrict('');
    setVenue('');
    setStartsAt('');
    setEndsAt('');
    setErr('');
  }

  function startEdit(ev: EventItem) {
    setEditingId(ev.id);
    setTitle(ev.title);
    const cat = ev.category?.trim() || 'Jatra Event';
    if (PRESET_CATEGORIES.includes(cat)) {
      setCategoryChoice(cat);
      setCustomCategory('');
    } else {
      setCategoryChoice('Custom Event');
      setCustomCategory(cat);
    }
    setDescription(ev.description ?? '');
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
      setErr('Event title is required.');
      return;
    }
    if (!startsAt) {
      setErr('Start date & time is required.');
      return;
    }
    const finalCategory =
      categoryChoice === 'Custom Event' && customCategory.trim()
        ? customCategory.trim()
        : categoryChoice;

    setBusy(true);
    try {
      const payload = {
        title: title.trim(),
        category: finalCategory,
        description: description.trim() || undefined,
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
        setOk('Event created under Our Events.');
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

  const visibleItems = (data?.items ?? []).filter(
    (ev) => catFilter === 'All' || (ev.category || 'Jatra Event') === catFilter,
  );

  return (
    <>
      <PageHeader
        title="Our Events"
        sub="Manage all Jatra Events and customized community events (Auditions, Cultural Programs, Health Camps, Festivals) shown in the mobile app."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              {editingId ? 'Edit Event' : 'Create New Event'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className={engBtnGhost}>
                <X className="h-4 w-4" /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={save} className="space-y-4">
            <Field label="Event Type / Category">
              <select
                className={engInput}
                value={categoryChoice}
                onChange={(e) => setCategoryChoice(e.target.value)}
              >
                {PRESET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            {categoryChoice === 'Custom Event' && (
              <Field label="Custom Event Category Name">
                <input
                  className={engInput}
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g. Award Show, Youth Meet, Concert"
                  maxLength={80}
                />
              </Field>
            )}
            <Field label="Event Title">
              <input
                className={engInput}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                placeholder="e.g. Konark Jatra Mahotsav or Bhubaneswar Meetup"
                required
              />
            </Field>
            <Field label="Short Description (optional)">
              <textarea
                rows={2}
                className={engInput}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={600}
                placeholder="Special guests, entry info, or event highlights…"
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
            <button type="submit" disabled={busy} className={`${engBtnPrimary} w-full`}>
              <Plus className="h-4 w-4" />
              {busy ? 'Saving…' : editingId ? 'Save Changes' : 'Publish Event'}
            </button>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap gap-2">
            {['All', ...PRESET_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  catFilter === cat
                    ? 'bg-ink text-surface'
                    : 'border border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <Card className="overflow-auto">
            {error ? (
              <p role="alert" className="p-5 text-sm text-danger">
                {error}
              </p>
            ) : (
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr>
                    <th className={stickyTh}>Event &amp; Category</th>
                    <th className={stickyTh}>Location</th>
                    <th className={stickyTh}>Schedule</th>
                    <th className={`${stickyTh} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && !data ? (
                    <TableSkeleton rows={5} cols={4} />
                  ) : !visibleItems.length ? (
                    <tr>
                      <td colSpan={4}>
                        <EmptyState
                          icon={<Calendar size={28} />}
                          title="No events yet."
                          hint="Create Jatra events or customized events on the left."
                        />
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((ev) => (
                      <tr key={ev.id} className="border-t border-line align-top">
                        <td className={td}>
                          <span className="mb-1 inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-text">
                            {ev.category || 'Jatra Event'}
                          </span>
                          <div className="font-medium text-ink">{ev.title}</div>
                          {ev.description && (
                            <div className="mt-1 line-clamp-2 text-xs text-muted">
                              {ev.description}
                            </div>
                          )}
                        </td>
                        <td className={`${td} text-xs text-muted`}>
                          {[ev.venue, ev.district].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className={`${td} whitespace-nowrap text-xs text-muted`}>
                          {new Date(ev.startsAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className={`${td} whitespace-nowrap text-right`}>
                          <IconAction label="Edit event" onClick={() => startEdit(ev)}>
                            <Pencil size={15} />
                          </IconAction>
                          <IconAction
                            label="Delete event"
                            tone="danger"
                            onClick={() => del(ev)}
                          >
                            <Trash2 size={15} />
                          </IconAction>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
            {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
          </Card>
        </div>
      </div>
    </>
  );
}
