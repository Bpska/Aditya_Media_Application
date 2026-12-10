'use client';
import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { PageHeader, Card } from '@/components/ui';
import { Field, Notice, engInput, engBtnPrimary } from '@/components/engagement';
import { api } from '@/lib/client';

type LegalRow = { id: string; slug: string; language: 'en' | 'od' | 'hi'; title: string; bodyHtml: string; updatedAt: string };
const SLUGS = [
  { slug: 'privacy', label: 'Privacy Policy' },
  { slug: 'terms', label: 'Terms of Service' },
  { slug: 'delete-account', label: 'Account Deletion' },
] as const;

export default function LegalPagesAdmin() {
  const [rows, setRows] = useState<LegalRow[]>([]);
  const [slug, setSlug] = useState<'privacy' | 'terms' | 'delete-account'>('privacy');
  const [language, setLanguage] = useState<'en' | 'od' | 'hi'>('en');
  const [title, setTitle] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    api<LegalRow[]>('admin/legal')
      .then(setRows)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    const match = rows.find((r) => r.slug === slug && r.language === language);
    if (match) {
      setTitle(match.title);
      setBodyHtml(match.bodyHtml);
    } else {
      const defTitle = SLUGS.find((s) => s.slug === slug)?.label ?? 'Legal Page';
      setTitle(defTitle);
      setBodyHtml('');
    }
    setOk('');
  }, [slug, language, rows]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    if (!title.trim() || !bodyHtml.trim()) {
      setErr('Title and HTML content are required.');
      return;
    }
    setBusy(true);
    try {
      const saved = await api<LegalRow>(`admin/legal/${slug}`, {
        method: 'PUT',
        body: JSON.stringify({ language, title: title.trim(), bodyHtml }),
      });
      setRows((prev) => {
        const idx = prev.findIndex((r) => r.slug === saved.slug && r.language === saved.language);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [...prev, saved];
      });
      setOk('Legal page saved and published.');
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Legal Pages" sub="Edit public Privacy Policy, Terms of Service, and Account Deletion pages served for Google Play." />

      <div className="mb-4 flex flex-wrap gap-3">
        <select className={`${engInput} w-auto`} value={slug} onChange={(e) => setSlug(e.target.value as typeof slug)} aria-label="Page">
          {SLUGS.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
        </select>
        <select className={`${engInput} w-auto`} value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} aria-label="Language">
          <option value="en">English (en)</option>
          <option value="od">Odia (od)</option>
          <option value="hi">Hindi (hi)</option>
        </select>
      </div>

      <Card className="p-5">
        <form onSubmit={save} className="space-y-4">
          <Field label="Page title">
            <input className={engInput} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} required />
          </Field>
          <Field label="Body HTML" hint="Leave empty or edit to override the built-in default template for this language.">
            <textarea
              rows={14}
              className={`${engInput} font-mono text-xs`}
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              placeholder="<p>Enter HTML content for this legal page...</p>"
              required
            />
          </Field>
          {err && <Notice kind="error">{err}</Notice>}
          {ok && <Notice kind="ok">{ok}</Notice>}
          <button disabled={busy} className={engBtnPrimary}>
            <Save className="h-4 w-4" />
            {busy ? 'Saving…' : 'Save & Publish'}
          </button>
        </form>
      </Card>
    </>
  );
}
