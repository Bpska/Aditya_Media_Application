'use client';

import { useState, type FormEvent } from 'react';
import { ImagePicker } from '@/components/ImageLibrary';
import { defaultAppearance, usePanelAppearance, type Appearance } from '@/components/PanelAppearance';
import { Field, Notice, engBtnGhost, engBtnPrimary, engInput } from '@/components/engagement';
import { Card } from '@/components/ui';
import { api } from '@/lib/client';

export default function AppearanceSettings() {
  const { appearance, loaded, error, apply } = usePanelAppearance();
  const [draft, setDraft] = useState<Appearance | null>(null);
  const value = draft ?? appearance;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ k: 'ok' | 'error'; t: string }>();

  function edit(change: Partial<Appearance>) {
    setDraft((current) => ({ ...(current ?? appearance), ...change }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice(undefined);
    try {
      const saved = await api<{ value: Appearance }>('admin/settings/admin.appearance', {
        method: 'PUT', body: JSON.stringify({ value }),
      });
      apply(saved.value);
      setDraft(null);
      setNotice({ k: 'ok', t: 'Panel appearance saved.' });
    } catch (err) {
      setNotice({ k: 'error', t: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="max-w-3xl p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink">Panel appearance</h2>
      <p className="mt-1 text-sm text-muted">These settings apply to all staff. Staff can start their own countdown from the top bar.</p>
      {error && <div className="mt-4"><Notice kind="error">{error}</Notice></div>}
      <form className="mt-5 space-y-4" onSubmit={save}>
        <fieldset className="space-y-5" disabled={!loaded || busy}>
          <div className="grid gap-4 sm:grid-cols-2">
            {([
              ['accent', 'Accent color', '#002e9e'],
              ['background', 'Background color', '#f7faff'],
            ] as const).map(([key, label, fallback]) => (
              <Field key={key} label={label}>
                <div className="flex items-center gap-3">
                  <input aria-label={label} className="h-10 w-14 cursor-pointer rounded border border-line bg-surface p-1" type="color"
                    value={value[key] ?? fallback} onChange={(event) => edit({ [key]: event.target.value })} />
                  <span className="font-mono text-xs text-muted">{value[key] ?? 'Default'}</span>
                  {value[key] && <button type="button" className={engBtnGhost} onClick={() => edit({ [key]: null })}>Reset</button>}
                </div>
              </Field>
            ))}
          </div>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-ink">Background image</h3>
            <ImagePicker value={value.image} onChoose={(image) => edit({ image: image.cdnUrl })} onClear={() => edit({ image: null })} />
          </section>
          <div className="grid gap-3 rounded-lg border border-line bg-surface p-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value.showClock}
              onChange={(event) => edit({ showClock: event.target.checked })} /> Show date and time (IST)</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value.showTimer}
              onChange={(event) => edit({ showTimer: event.target.checked })} /> Show countdown timer</label>
            <Field label="Default countdown in minutes">
              <input type="number" className={`${engInput} max-w-40`} min={1} max={120} required
                value={value.timerMinutes || ''} onChange={(event) => edit({ timerMinutes: Number(event.target.value) })} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={engBtnPrimary} disabled={!draft}>{busy ? 'Saving…' : 'Save appearance'}</button>
            <button type="button" className={engBtnGhost} onClick={() => setDraft(defaultAppearance)}>Restore defaults</button>
          </div>
        </fieldset>
        {notice && <Notice kind={notice.k}>{notice.t}</Notice>}
      </form>
    </Card>
  );
}
