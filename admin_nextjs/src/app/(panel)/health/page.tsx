'use client';
import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader, Card } from '@/components/ui';
import { Field, Notice, engInput, engBtnPrimary, IconAction } from '@/components/engagement';
import { api } from '@/lib/client';
import { ImagePicker, imagePreviewUrl } from '@/components/ImageLibrary';

type Guideline = { title: string; body: string };
type Disease = { title: string; causes: string; imageUrl?: string };

export default function HealthAdminPage() {
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [gTitle, setGTitle] = useState('');
  const [gBody, setGBody] = useState('');
  const [dTitle, setDTitle] = useState('');
  const [dCauses, setDCauses] = useState('');
  const [dImage, setDImage] = useState('');
  const [notice, setNotice] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ items?: { key: string; value: unknown }[]; data?: { key: string; value: unknown }[] }>('admin/settings')
      .then((res) => {
        const list = res?.items ?? res?.data ?? [];
        const raw = list.find((r) => r.key === 'health.amaSarira')?.value as
          | { guidelines?: Guideline[]; diseases?: Disease[] }
          | undefined;
        if (raw?.guidelines) setGuidelines(raw.guidelines);
        if (raw?.diseases) setDiseases(raw.diseases);
      })
      .catch(() => {});
  }, []);

  async function persist(nextGuidelines: Guideline[], nextDiseases: Disease[]) {
    setSaving(true);
    setNotice(null);
    try {
      await api('admin/settings/health.amaSarira', {
        method: 'PUT',
        body: JSON.stringify({ value: { guidelines: nextGuidelines, diseases: nextDiseases } }),
      });
      setNotice({ k: 'ok', t: 'Saved Ama Sarira (Our Health) content.' });
    } catch (ex) {
      setNotice({ k: 'error', t: (ex as Error).message });
    } finally {
      setSaving(false);
    }
  }

  function addGuideline(e: React.FormEvent) {
    e.preventDefault();
    if (!gTitle.trim() || !gBody.trim()) return;
    const next = [{ title: gTitle.trim(), body: gBody.trim() }, ...guidelines];
    setGuidelines(next);
    setGTitle('');
    setGBody('');
    void persist(next, diseases);
  }

  function addDisease(e: React.FormEvent) {
    e.preventDefault();
    if (!dTitle.trim() || !dCauses.trim()) return;
    const next = [
      { title: dTitle.trim(), causes: dCauses.trim(), imageUrl: dImage.trim() || undefined },
      ...diseases,
    ];
    setDiseases(next);
    setDTitle('');
    setDCauses('');
    setDImage('');
    void persist(guidelines, next);
  }

  return (
    <>
      <PageHeader
        title="Ama Sarira (Our Health)"
        sub="Manage Odia health guidelines, news, and disease (rogo) entries with illustrative images."
      />
      {notice && <div className="mb-4"><Notice kind={notice.k}>{notice.t}</Notice></div>}

      <div className="grid grid-cols-2 gap-6 max-[1000px]:grid-cols-1">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Health Guidelines &amp; News (ସ୍ୱାସ୍ଥ୍ୟ ନିୟମାବଳୀ)</h2>
          <form onSubmit={addGuideline} className="mt-4 space-y-3">
            <Field label="Title (Odia / English)">
              <input className={engInput} value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="ପ୍ରତିଦିନ ୮-୧୦ ଗ୍ଲାସ୍ ପାଣି ପିଅନ୍ତୁ" />
            </Field>
            <Field label="Guideline / News Details">
              <textarea rows={3} className={engInput} value={gBody} onChange={(e) => setGBody(e.target.value)} placeholder="ବିସ୍ତୃତ ସ୍ୱାସ୍ଥ୍ୟ ସୂଚନା…" />
            </Field>
            <button type="submit" disabled={saving} className={engBtnPrimary}>
              <Plus size={15} /> Add Guideline
            </button>
          </form>
          <div className="mt-5 divide-y divide-line">
            {guidelines.map((g, idx) => (
              <div key={idx} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{g.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{g.body}</p>
                </div>
                <IconAction
                  label="Delete"
                  tone="danger"
                  onClick={() => {
                    const next = guidelines.filter((_, i) => i !== idx);
                    setGuidelines(next);
                    void persist(next, diseases);
                  }}
                >
                  <Trash2 size={14} />
                </IconAction>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Disease &amp; Causes Library (ରୋଗ ଓ କାରଣ)</h2>
          <form onSubmit={addDisease} className="mt-4 space-y-3">
            <Field label="Disease Name (Odia / English)">
              <input className={engInput} value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="ମଧୁମେହ (Diabetes)" />
            </Field>
            <Field label="Causes / Reasons (କାରଣ)">
              <textarea rows={3} className={engInput} value={dCauses} onChange={(e) => setDCauses(e.target.value)} placeholder="କାରଣ ଓ ଲକ୍ଷଣ…" />
            </Field>
            <Field label="Illustrative Image (optional)">
              <ImagePicker
                value={dImage || null}
                ratioHint="Recommended ratio: 1:1 square (800×800 px) or 4:3 (1200×900 px)"
                onChoose={(img) => setDImage(img.cdnUrl)}
                onClear={() => setDImage('')}
              />
            </Field>
            <button type="submit" disabled={saving} className={engBtnPrimary}>
              <Plus size={15} /> Add Disease Entry
            </button>
          </form>
          <div className="mt-5 divide-y divide-line">
            {diseases.map((d, idx) => (
              <div key={idx} className="flex items-start justify-between gap-3 py-3">
                <div className="flex items-start gap-3">
                  {d.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imagePreviewUrl(d.imageUrl)} alt={d.title} className="h-12 w-16 rounded-md object-cover" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-ink">{d.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{d.causes}</p>
                  </div>
                </div>
                <IconAction
                  label="Delete"
                  tone="danger"
                  onClick={() => {
                    const next = diseases.filter((_, i) => i !== idx);
                    setDiseases(next);
                    void persist(guidelines, next);
                  }}
                >
                  <Trash2 size={14} />
                </IconAction>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
