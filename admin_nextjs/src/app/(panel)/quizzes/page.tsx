'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import {
  Field,
  Notice,
  Tabs,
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
import {
  CalendarClock,
  FolderPlus,
  HelpCircle,
  Layers,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';

type QuizCategory = {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  _count?: { quizzes: number };
};

type Quiz = {
  id: string;
  categoryId: string | null;
  category?: { id: string; name: string } | null;
  question: string;
  options: string[];
  answerIndex: number;
  points: number;
  forDate: string;
  scheduledAt: string | null;
  sortOrder: number;
  isPublished: boolean;
  deletedAt?: string | null;
  daysLeft?: number;
  _count: { attempts: number };
};

type PublishMode = 'publish' | 'schedule' | 'draft';

const todayIst = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

function defaultScheduleLocal(): string {
  const nextHour = new Date(Date.now() + 60 * 60 * 1000);
  const ist = new Date(nextHour.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}

function isoToIstLocalInput(iso?: string | null): string {
  if (!iso) return defaultScheduleLocal();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return defaultScheduleLocal();
  const ist = new Date(d.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}

function formatIstDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function quizStatusValue(z: Quiz): 'published' | 'scheduled' | 'draft' {
  if (!z.isPublished) return 'draft';
  if (z.scheduledAt && new Date(z.scheduledAt).getTime() > Date.now()) {
    return 'scheduled';
  }
  return 'published';
}

export default function QuizzesPage() {
  const [tab, setTab] = useState<'manage' | 'recycle'>('manage');

  // ---------- Categories ----------
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingCat, setEditingCat] = useState<QuizCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(0);
  const [catBusy, setCatBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    setCatLoading(true);
    try {
      const list = await api<QuizCategory[]>('admin/quiz-categories');
      setCategories(list);
      setFormCatId((prev) => prev || list[0]?.id || '');
    } catch {
      // handled in UI notice when needed
    } finally {
      setCatLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  // ---------- Active & Scheduled Quizzes ----------
  const [page, setPage] = useState(1);
  const [stateFilter, setStateFilter] = useState<'all' | 'published' | 'scheduled' | 'draft'>('all');
  const { data, error, loading, reload } = useList<Quiz>('admin/quizzes', {
    page,
    categoryId: selectedCatId || undefined,
    state: stateFilter === 'all' ? undefined : stateFilter,
  });

  // ---------- Quiz Recycle Bin (20-day auto-delete) ----------
  const [binPage, setBinPage] = useState(1);
  const {
    data: binData,
    error: binError,
    loading: binLoading,
    reload: reloadBin,
  } = useList<Quiz>('admin/quizzes/recycle-bin', { page: binPage });

  // ---------- Question Editor ----------
  const [editing, setEditing] = useState<Quiz | null>(null);
  const [formCatId, setFormCatId] = useState<string>('');
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState(['', '', '', '', '', '']);
  const [ans, setAns] = useState(0);
  const [points, setPoints] = useState(10);
  const [date, setDate] = useState(todayIst());
  const [order, setOrder] = useState(0);
  const [publishMode, setPublishMode] = useState<PublishMode>('publish');
  const [scheduleInput, setScheduleInput] = useState(defaultScheduleLocal());
  const [notice, setNotice] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === (selectedCatId || formCatId)) ?? null,
    [categories, selectedCatId, formCatId],
  );

  function selectCategoryFilter(catId: string) {
    setSelectedCatId(catId);
    setPage(1);
    if (catId && !editing) {
      setFormCatId(catId);
    }
  }

  function openCategoryForm(cat: QuizCategory | null) {
    setEditingCat(cat);
    setCatName(cat?.name ?? '');
    setCatDesc(cat?.description ?? '');
    setCatOrder(cat?.sortOrder ?? categories.length + 1);
    setShowCatForm(true);
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    setCatBusy(true);
    setNotice(null);
    try {
      const saved = await api<QuizCategory>(
        editingCat ? `admin/quiz-categories/${editingCat.id}` : 'admin/quiz-categories',
        {
          method: editingCat ? 'PATCH' : 'POST',
          body: JSON.stringify({
            name: catName.trim(),
            description: catDesc.trim() || undefined,
            sortOrder: catOrder,
          }),
        },
      );
      setShowCatForm(false);
      setEditingCat(null);
      await loadCategories();
      setSelectedCatId(saved.id);
      setFormCatId(saved.id);
      setNotice({
        k: 'ok',
        t: editingCat
          ? `Updated category "${saved.name}".`
          : `Created category "${saved.name}". Now create quiz questions under it.`,
      });
    } catch (e2) {
      setNotice({ k: 'error', t: (e2 as Error).message });
    } finally {
      setCatBusy(false);
    }
  }

  async function deleteCategory(cat: QuizCategory) {
    if (
      !confirm(
        `Delete category "${cat.name}"? Questions inside it will remain safe as uncategorized.`,
      )
    ) {
      return;
    }
    setNotice(null);
    try {
      await api(`admin/quiz-categories/${cat.id}`, { method: 'DELETE' });
      if (selectedCatId === cat.id) setSelectedCatId('');
      await loadCategories();
      reload();
      setNotice({ k: 'ok', t: `Deleted category "${cat.name}".` });
    } catch (e2) {
      setNotice({ k: 'error', t: (e2 as Error).message });
    }
  }

  function edit(quiz: Quiz | null) {
    setEditing(quiz);
    setFormCatId(quiz?.categoryId ?? (selectedCatId || categories[0]?.id || ''));
    setQ(quiz?.question ?? '');
    setOpts(Array.from({ length: 6 }, (_, i) => quiz?.options[i] ?? ''));
    setAns(quiz?.answerIndex ?? 0);
    setPoints(quiz?.points ?? 10);
    setDate(quiz?.forDate.slice(0, 10) ?? todayIst());
    setOrder(quiz?.sortOrder ?? 0);
    if (!quiz) {
      setPublishMode('publish');
      setScheduleInput(defaultScheduleLocal());
    } else if (!quiz.isPublished) {
      setPublishMode('draft');
      setScheduleInput(isoToIstLocalInput(quiz.scheduledAt));
    } else if (quiz.scheduledAt && new Date(quiz.scheduledAt).getTime() > Date.now()) {
      setPublishMode('schedule');
      setScheduleInput(isoToIstLocalInput(quiz.scheduledAt));
    } else {
      setPublishMode('publish');
      setScheduleInput(isoToIstLocalInput(quiz.scheduledAt));
    }
    setErr('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!formCatId) {
      setErr('Please create or select a Quiz Category first.');
      return;
    }
    const values = opts.map((option) => option.trim());
    if (!values[ans]) {
      setErr('Select a correct answer option that has text.');
      return;
    }
    const options = values.filter(Boolean);
    const answerIndex = values.slice(0, ans).filter(Boolean).length;

    let scheduledAt: string | null = null;
    let forDate = date;
    let isPublished = true;

    if (publishMode === 'draft') {
      isPublished = false;
      scheduledAt = null;
    } else if (publishMode === 'schedule') {
      if (!scheduleInput) {
        setErr('Pick a schedule date & time.');
        return;
      }
      const parsed = new Date(`${scheduleInput}:00+05:30`);
      if (Number.isNaN(parsed.getTime())) {
        setErr('Invalid schedule date & time.');
        return;
      }
      scheduledAt = parsed.toISOString();
      forDate = scheduleInput.slice(0, 10);
      isPublished = true;
    } else {
      isPublished = true;
      scheduledAt = null;
    }

    setBusy(true);
    try {
      await api(editing ? `admin/quizzes/${editing.id}` : 'admin/quizzes', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({
          categoryId: formCatId,
          question: q,
          options,
          answerIndex,
          points,
          forDate,
          scheduledAt,
          sortOrder: order,
          isPublished,
        }),
      });
      edit(null);
      reload();
      void loadCategories();
      setNotice({
        k: 'ok',
        t:
          publishMode === 'schedule'
            ? 'Quiz question scheduled successfully.'
            : editing
              ? 'Quiz question updated.'
              : 'Quiz question created under category.',
      });
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function moveToRecycleBin(z: Quiz) {
    if (
      !confirm(
        'Move this quiz question to the Recycle Bin? Items in the Recycle Bin are automatically permanently deleted after 20 days.',
      )
    ) {
      return;
    }
    setNotice(null);
    try {
      await api(`admin/quizzes/${z.id}`, { method: 'DELETE' });
      reload();
      reloadBin();
      void loadCategories();
      setNotice({
        k: 'ok',
        t: 'Moved question to Recycle Bin (auto-deletes after 20 days).',
      });
    } catch (e2) {
      setNotice({ k: 'error', t: (e2 as Error).message });
    }
  }

  async function restoreFromBin(z: Quiz) {
    setNotice(null);
    try {
      await api(`admin/quizzes/recycle-bin/${z.id}/restore`, { method: 'POST' });
      reloadBin();
      reload();
      void loadCategories();
      setNotice({ k: 'ok', t: 'Restored quiz question to Drafts.' });
    } catch (e2) {
      setNotice({ k: 'error', t: (e2 as Error).message });
    }
  }

  async function purgeFromBin(z: Quiz) {
    if (!confirm('Permanently delete this quiz question now? This cannot be undone.')) return;
    setNotice(null);
    try {
      await api(`admin/quizzes/recycle-bin/${z.id}`, { method: 'DELETE' });
      reloadBin();
      setNotice({ k: 'ok', t: 'Permanently deleted quiz question.' });
    } catch (e2) {
      setNotice({ k: 'error', t: (e2 as Error).message });
    }
  }

  const totalAttempts = data?.items.reduce((a, z) => a + z._count.attempts, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Category-wise Quizzes & Scheduler"
        sub="Step 1: Create or pick a Quiz Category. Step 2: Create or schedule quiz questions under that category. Trashed quizzes auto-delete after 20 days."
        action={
          <button
            type="button"
            onClick={() => openCategoryForm(null)}
            className={engBtnPrimary}
          >
            <FolderPlus size={16} />
            + Create Category
          </button>
        }
      />

      {notice && (
        <div className="mb-4">
          <Notice kind={notice.k}>{notice.t}</Notice>
        </div>
      )}

      {/* Step 1: Quiz Categories Bar */}
      <Card className="mb-6 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-amber" />
            <h2 className="text-sm font-semibold text-ink">1. Quiz Categories</h2>
            <span className="text-xs text-muted">
              (Click a category to view or add questions under it)
            </span>
          </div>
          {selectedCatId && (
            <button
              type="button"
              onClick={() => selectCategoryFilter('')}
              className="text-xs font-medium text-amber-text hover:underline"
            >
              Show all categories
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => selectCategoryFilter('')}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCatId === ''
                ? 'border-amber bg-amber-50 text-amber-text'
                : 'border-line bg-surface text-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            All Categories
          </button>

          {catLoading && categories.length === 0 ? (
            <span className="px-2 py-1 text-xs text-muted">Loading categories…</span>
          ) : (
            categories.map((cat) => {
              const active = selectedCatId === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`inline-flex items-center gap-1.5 rounded-full border pl-3.5 pr-1.5 py-1 text-xs transition-colors ${
                    active
                      ? 'border-amber bg-amber-50 text-amber-text font-semibold'
                      : 'border-line bg-surface text-ink hover:bg-subtle'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectCategoryFilter(cat.id)}
                    className="inline-flex items-center gap-1.5 text-left"
                  >
                    <span>{cat.name}</span>
                    <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[11px] text-muted">
                      {cat._count?.quizzes ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    title={`Edit ${cat.name}`}
                    onClick={() => openCategoryForm(cat)}
                    className="rounded-full p-1 text-muted hover:bg-subtle hover:text-ink"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    title={`Delete ${cat.name}`}
                    onClick={() => deleteCategory(cat)}
                    className="rounded-full p-1 text-muted hover:bg-danger-50 hover:text-danger"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {showCatForm && (
          <form
            onSubmit={saveCategory}
            className="mt-4 grid grid-cols-1 gap-3 rounded-md border border-line bg-subtle/40 p-4 sm:grid-cols-4"
          >
            <Field label={editingCat ? 'Edit Category Name' : 'New Category Name'}>
              <input
                className={engInput}
                placeholder="e.g. Odisha History"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
                autoFocus
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description (optional)">
                <input
                  className={engInput}
                  placeholder="Short topic summary"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Order">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={999}
                  className={engInput}
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                />
                <button type="submit" disabled={catBusy} className={engBtnPrimary}>
                  {catBusy ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCatForm(false);
                    setEditingCat(null);
                  }}
                  className={engBtnGhost}
                >
                  Cancel
                </button>
              </div>
            </Field>
          </form>
        )}
      </Card>

      <Tabs
        tabs={[
          { key: 'manage', label: `Questions & Schedule (${data?.total ?? 0})` },
          {
            key: 'recycle',
            label: `Recycle Bin • 20-Day Auto-Delete (${binData?.total ?? 0})`,
          },
        ]}
        active={tab}
        onChange={(k) => setTab(k as 'manage' | 'recycle')}
      />

      {tab === 'recycle' ? (
        <Card className="max-h-[70vh] overflow-auto">
          <div className="border-b border-line bg-subtle/40 px-4 py-3 text-xs text-muted">
            Deleted and expired quiz questions stay in the Recycle Bin for <strong>20 days</strong>, after which they are <strong>automatically permanently deleted</strong>.
          </div>
          {binError ? (
            <p role="alert" className="p-5 text-sm text-danger">
              {binError}
            </p>
          ) : (
            <table className="w-full min-w-[680px]">
              <thead>
                <tr>
                  <th className={stickyTh}>Question</th>
                  <th className={stickyTh}>Category</th>
                  <th className={stickyTh}>Moved to Bin</th>
                  <th className={stickyTh}>Auto-Delete In</th>
                  <th className={`${stickyTh} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {binLoading && !binData ? (
                  <TableSkeleton rows={4} cols={5} />
                ) : !binData?.items.length ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        icon={<Trash2 size={28} />}
                        title="Quiz Recycle Bin is empty."
                        hint="Deleted quiz questions appear here and auto-delete after 20 days."
                      />
                    </td>
                  </tr>
                ) : (
                  binData.items.map((item) => (
                    <tr key={item.id} className="border-t border-line">
                      <td className={`${td} font-medium text-ink`}>{item.question}</td>
                      <td className={`${td} text-xs text-muted`}>
                        {item.category?.name ?? 'Uncategorized'}
                      </td>
                      <td className={`${td} whitespace-nowrap text-xs text-muted`}>
                        {item.deletedAt
                          ? new Date(item.deletedAt).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td className={td}>
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          {item.daysLeft ?? 20} {(item.daysLeft ?? 20) === 1 ? 'day' : 'days'} left
                        </span>
                      </td>
                      <td className={`${td} text-right`}>
                        <div className="inline-flex items-center gap-1">
                          <IconAction
                            label="Restore to drafts"
                            onClick={() => restoreFromBin(item)}
                          >
                            <RotateCcw size={14} />
                          </IconAction>
                          <IconAction
                            label="Delete permanently"
                            tone="danger"
                            onClick={() => purgeFromBin(item)}
                          >
                            <Trash2 size={14} />
                          </IconAction>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
          {binData && (
            <Pager
              page={binPage}
              limit={binData.limit}
              total={binData.total}
              onPage={setBinPage}
            />
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-3 gap-6 max-[1100px]:grid-cols-1">
          <div className="col-span-2 max-[1100px]:col-span-1">
            <div className="mb-4 grid grid-cols-3 gap-4 max-[680px]:grid-cols-1">
              <Card className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Categories
                </p>
                <p className="mt-1.5 font-display text-2xl font-semibold text-ink">
                  {categories.length}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Questions (filtered)
                </p>
                <p className="mt-1.5 font-display text-2xl font-semibold text-ink">
                  {data?.total ?? 0}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Attempts (this page)
                </p>
                <p className="mt-1.5 font-display text-2xl font-semibold text-ink">
                  {totalAttempts}
                </p>
              </Card>
            </div>

            {/* Quick Status Filter Pills */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', 'All Statuses'],
                  ['published', 'Published'],
                  ['scheduled', 'Scheduled'],
                  ['draft', 'Drafts'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setStateFilter(key);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    stateFilter === key
                      ? 'bg-ink text-surface'
                      : 'border border-line bg-surface text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <Card className="max-h-[65vh] overflow-auto">
              {error ? (
                <p role="alert" className="p-5 text-sm text-danger">
                  {error}
                </p>
              ) : (
                <table className="w-full min-w-[620px]">
                  <thead>
                    <tr>
                      <th className={stickyTh}>Date / Schedule</th>
                      <th className={stickyTh}>Category &amp; Question</th>
                      <th className={`${stickyTh} text-right`}>Pts</th>
                      <th className={`${stickyTh} text-right`}>Attempts</th>
                      <th className={`${stickyTh} text-right`}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading && !data ? (
                      <TableSkeleton rows={4} cols={5} />
                    ) : !data?.items.length ? (
                      <tr>
                        <td colSpan={5}>
                          <EmptyState
                            icon={<HelpCircle size={28} />}
                            title="No quiz questions in this view."
                            hint="Select a category and create or schedule a question on the right."
                          />
                        </td>
                      </tr>
                    ) : (
                      data.items.map((z) => {
                        const statusVal = quizStatusValue(z);
                        return (
                          <tr key={z.id} className="border-t border-line align-top">
                            <td className={`${td} whitespace-nowrap`}>
                              <div className="font-medium text-ink">
                                {z.forDate.slice(0, 10)}
                              </div>
                              {z.scheduledAt && (
                                <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-text">
                                  <CalendarClock size={12} />
                                  {formatIstDateTime(z.scheduledAt)}
                                </div>
                              )}
                              <div className="mt-1">
                                <Status value={statusVal} />
                              </div>
                            </td>
                            <td className={td}>
                              <span className="mb-1 inline-block rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                                {z.category?.name ?? 'Uncategorized'}
                              </span>
                              <div className="font-medium text-ink">{z.question}</div>
                              <div className="mt-1 text-xs text-muted">
                                Correct: <strong>{z.options[z.answerIndex]}</strong> • Order{' '}
                                {z.sortOrder}
                              </div>
                            </td>
                            <td className={`${td} text-right tabular-nums`}>{z.points}</td>
                            <td className={`${td} text-right tabular-nums`}>
                              {z._count.attempts}
                            </td>
                            <td className={`${td} whitespace-nowrap text-right`}>
                              <IconAction label="Edit question" onClick={() => edit(z)}>
                                <Pencil size={16} />
                              </IconAction>
                              <IconAction
                                label="Move to Recycle Bin (20-day auto-delete)"
                                tone="danger"
                                onClick={() => moveToRecycleBin(z)}
                              >
                                <Trash2 size={16} />
                              </IconAction>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}
              {data && (
                <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />
              )}
            </Card>
          </div>

          {/* Step 2: Create / Schedule Quiz Question under Category */}
          <Card className="h-fit p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-ink">
                {editing ? 'Edit Quiz Question' : '2. Create Quiz Under Category'}
              </h2>
              {activeCategory && !editing && (
                <p className="mt-0.5 text-xs text-muted">
                  Creating inside <strong>{activeCategory.name}</strong>
                </p>
              )}
            </div>

            <form onSubmit={save} className="space-y-4">
              <Field label="Quiz Category">
                <select
                  className={engInput}
                  value={formCatId}
                  onChange={(e) => setFormCatId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Select a category…
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Question">
                <input
                  className={engInput}
                  placeholder="Enter quiz question…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  required
                />
              </Field>

              {opts.map((o, i) => (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Field label={`Option ${i + 1}${i < 2 ? ' *' : ''}`}>
                      <input
                        className={engInput}
                        value={o}
                        onChange={(e) =>
                          setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))
                        }
                        required={i < 2}
                      />
                    </Field>
                  </div>
                  <label className="flex items-center gap-1 pb-2 text-xs text-muted">
                    <input
                      type="radio"
                      name="ans"
                      className="accent-amber-500"
                      checked={ans === i}
                      onChange={() => setAns(i)}
                    />{' '}
                    Correct
                  </label>
                </div>
              ))}

              {/* Publish / Schedule Option */}
              <Field label="Publish or Schedule">
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['publish', 'Publish'],
                      ['schedule', 'Schedule'],
                      ['draft', 'Draft'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPublishMode(mode)}
                      className={`rounded-md border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        publishMode === mode
                          ? 'border-amber bg-amber-50 text-amber-text'
                          : 'border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </Field>

              {publishMode === 'schedule' ? (
                <Field
                  label="Schedule Date & Time (IST)"
                  hint="Question goes live automatically at this exact date & time."
                >
                  <input
                    type="datetime-local"
                    className={engInput}
                    value={scheduleInput}
                    onChange={(e) => setScheduleInput(e.target.value)}
                    required
                  />
                </Field>
              ) : (
                <Field label="Quiz Date">
                  <input
                    type="date"
                    className={engInput}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </Field>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Field label="Points">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className={engInput}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                  />
                </Field>
                <Field label="Display order">
                  <input
                    type="number"
                    min={0}
                    max={999}
                    className={engInput}
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value))}
                  />
                </Field>
              </div>

              {editing && (
                <button
                  type="button"
                  onClick={() => edit(null)}
                  className="text-sm text-muted hover:underline"
                >
                  Cancel edit
                </button>
              )}

              <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface px-5 py-4">
                <button className={`${engBtnPrimary} w-full`} disabled={busy}>
                  {busy
                    ? 'Saving…'
                    : publishMode === 'schedule'
                      ? 'Schedule Question'
                      : editing
                        ? 'Update Question'
                        : 'Save Question'}
                </button>
              </div>
              {err && <Notice kind="error">{err}</Notice>}
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
