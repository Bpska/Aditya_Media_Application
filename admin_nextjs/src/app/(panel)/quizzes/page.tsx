'use client';
import { useState } from 'react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Field, Notice, engInput, engBtnPrimary, stickyTh, TableSkeleton, EmptyState, IconAction } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import { HelpCircle, Pencil, Trash2 } from 'lucide-react';

type Quiz = { id: string; question: string; options: string[]; answerIndex: number; points: number; forDate: string; sortOrder: number; isPublished: boolean; _count: { attempts: number } };
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export default function Quizzes() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useList<Quiz>('admin/quizzes', { page });
  const [editing, setEditing] = useState<Quiz | null>(null);
  const [order, setOrder] = useState(0);
  const [published, setPublished] = useState(false);
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState(['', '', '', '', '', '']);
  const [ans, setAns] = useState(0);
  const [points, setPoints] = useState(10);
  const [date, setDate] = useState(today());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  function edit(quiz: Quiz | null) {
    setEditing(quiz);
    setQ(quiz?.question ?? '');
    setOpts(Array.from({ length: 6 }, (_, i) => quiz?.options[i] ?? ''));
    setAns(quiz?.answerIndex ?? 0);
    setPoints(quiz?.points ?? 10);
    setDate(quiz?.forDate.slice(0, 10) ?? today());
    setOrder(quiz?.sortOrder ?? 0);
    setPublished(quiz?.isPublished ?? false);
    setErr('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const values = opts.map((option) => option.trim());
    if (!values[ans]) {
      setErr('Select a correct answer with text.');
      return;
    }
    const options = values.filter(Boolean);
    const answerIndex = values.slice(0, ans).filter(Boolean).length;
    setBusy(true);
    try {
      await api(editing ? `admin/quizzes/${editing.id}` : 'admin/quizzes', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({ question: q, options, answerIndex, points, forDate: date, sortOrder: order, isPublished: published }),
      });
      edit(null);
      reload();
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }
  async function del(z: Quiz) {
    if (confirm('Delete this unanswered question?')) {
      await api(`admin/quizzes/${z.id}`, { method: 'DELETE' }).then(reload).catch((e) => alert(e.message));
    }
  }

  async function seedBasicQuizzes() {
    setErr('');
    setBusy(true);
    const sample = [
      {
        question: 'Which city is the capital of Odisha?',
        options: ['Cuttack', 'Bhubaneswar', 'Puri', 'Rourkela'],
        answerIndex: 1,
        points: 10,
      },
      {
        question: 'Where is the famous Sun Temple located in Odisha?',
        options: ['Konark', 'Berhampur', 'Sambalpur', 'Balasore'],
        answerIndex: 0,
        points: 10,
      },
      {
        question: 'Which is the largest brackish water lagoon in Asia?',
        options: ['Dal Lake', 'Chilika Lake', 'Pulicat Lake', 'Wular Lake'],
        answerIndex: 1,
        points: 10,
      },
      {
        question: 'Which major river flows through Cuttack and Sambalpur?',
        options: ['Godavari', 'Krishna', 'Mahanadi', 'Narmada'],
        answerIndex: 2,
        points: 10,
      },
      {
        question: 'Which festival is celebrated globally in Puri with grand chariots?',
        options: ['Raja Parba', 'Rath Yatra', 'Nuakhai', 'Dhanu Jatra'],
        answerIndex: 1,
        points: 10,
      },
    ];
    try {
      const targetDate = today();
      for (let i = 0; i < sample.length; i++) {
        await api('admin/quizzes', {
          method: 'POST',
          body: JSON.stringify({
            ...sample[i],
            forDate: targetDate,
            sortOrder: i + 1,
            isPublished: true,
          }),
        });
      }
      reload();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const totalAttempts = data?.items.reduce((a, z) => a + z._count.attempts, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Daily quizzes"
        sub="Group questions by date, set their order, and publish them for the daily mobile quiz."
        action={
          <button
            type="button"
            disabled={busy}
            onClick={seedBasicQuizzes}
            className={engBtnPrimary}
          >
            {busy ? 'Adding…' : '+ Add 5 Basic Quizzes'}
          </button>
        }
      />
      <div className="grid grid-cols-3 gap-6 max-[1100px]:grid-cols-1">
        <div className="col-span-2 max-[1100px]:col-span-1">
          <div className="mb-4 grid grid-cols-2 gap-4 max-[600px]:grid-cols-1">
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Quizzes (this page)</p>
              <p className="mt-2 font-display text-3xl font-semibold text-ink">{data?.items.length ?? 0}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Attempts (this page)</p>
              <p className="mt-2 font-display text-3xl font-semibold text-ink">{totalAttempts}</p>
              <p className="mt-1 text-xs text-muted">Average score isn&apos;t tracked by the backend yet — only pass/fail attempt counts.</p>
            </Card>
          </div>
          <Card className="max-h-[60vh] overflow-auto">
            {error ? (
              <p role="alert" className="p-5 text-sm text-danger">{error}</p>
            ) : (
              <table className="w-full min-w-[560px]">
                <thead><tr><th className={stickyTh}>Date</th><th className={stickyTh}>Question</th><th className={`${stickyTh} text-right`}>Points</th><th className={`${stickyTh} text-right`}>Attempts</th><th className={`${stickyTh} text-right`}>Action</th></tr></thead>
                <tbody>
                  {loading && !data ? (
                    <TableSkeleton rows={4} cols={5} />
                  ) : !data?.items.length ? (
                    <tr><td colSpan={5}><EmptyState icon={<HelpCircle size={28} />} title="No quizzes yet." hint="Add today's question on the right." /></td></tr>
                  ) : (
                    data.items.map((z) => (
                      <tr key={z.id} className="border-t border-line align-top">
                        <td className={`${td} whitespace-nowrap`}>{z.forDate.slice(0, 10)}</td>
                        <td className={td}><div className="font-medium text-ink">{z.question}</div><div className="mt-1 text-xs text-muted">Answer: {z.options[z.answerIndex]} ? Order {z.sortOrder}</div><Status value={z.isPublished ? 'published' : 'draft'} /></td>
                        <td className={`${td} text-right tabular-nums`}>{z.points}</td>
                        <td className={`${td} text-right tabular-nums`}>{z._count.attempts}</td>
                        <td className={`${td} text-right whitespace-nowrap`}><IconAction label="Edit question" onClick={() => edit(z)}><Pencil size={16} /></IconAction>{z._count.attempts === 0 && <IconAction label="Delete question" tone="danger" onClick={() => del(z)}><Trash2 size={16} /></IconAction>}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
            {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
          </Card>
        </div>
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">{editing ? 'Edit question' : 'New question'}</h2>
          <form onSubmit={save} className="space-y-4">
            <Field label="Question"><input className={engInput} value={q} onChange={(e) => setQ(e.target.value)} required /></Field>
            {opts.map((o, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="flex-1"><Field label={`Option ${i + 1}`}><input className={engInput} value={o} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))} required={i < 2} /></Field></div>
                <label className="flex items-center gap-1 pb-2 text-xs text-muted">
                  <input type="radio" name="ans" className="accent-amber-500" checked={ans === i} onChange={() => setAns(i)} /> Correct
                </label>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><input type="date" className={engInput} value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
              <Field label="Points"><input type="number" min={1} max={100} className={engInput} value={points} onChange={(e) => setPoints(Number(e.target.value))} /></Field>
            </div>
            <Field label="Display order"><input type="number" min={0} max={999} className={engInput} value={order} onChange={(e) => setOrder(Number(e.target.value))} /></Field>
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Published for this date</label>
            {editing && <button type="button" onClick={() => edit(null)} className="text-sm text-muted">Cancel edit</button>}
            <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface px-5 py-4">
              <button className={`${engBtnPrimary} w-full`} disabled={busy}>{busy ? 'Saving?' : 'Save question'}</button>
            </div>
            {err && <Notice kind="error">{err}</Notice>}
          </form>
        </Card>
      </div>
    </>
  );
}
