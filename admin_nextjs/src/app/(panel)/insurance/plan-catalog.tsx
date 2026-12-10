'use client';

import { useState, type FormEvent } from 'react';
import { Card } from '@/components/ui';
import { Field, Notice, engInput, engBtnPrimary, engBtnGhost } from '@/components/engagement';
import { api } from '@/lib/client';

type Plan = {
  id: string; nameEnglish: string; nameOdia: string; description: string;
  yearlyPremium: number; coverAmount: number; sortOrder: number; isPopular: boolean; isPublished: boolean;
};

export default function PlanCatalog() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selected, setSelected] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const current = plans.find((plan) => plan.id === selected);

  async function load() {
    setOpen(true);
    setBusy(true);
    setError('');
    try {
      const items = await api<Plan[]>('admin/insurance/plans');
      setPlans(items);
      setSelected((id) => items.some((plan) => plan.id === id) ? id : items[0]?.id ?? '');
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current) return;
    const form = new FormData(event.currentTarget);
    const body = {
      nameEnglish: form.get('nameEnglish'), nameOdia: form.get('nameOdia'), description: form.get('description'),
      yearlyPremium: Number(form.get('yearlyPremium')), coverAmount: Number(form.get('coverAmount')),
      sortOrder: Number(form.get('sortOrder')), isPopular: form.has('isPopular'), isPublished: form.has('isPublished'),
    };
    setError('');
    setSaved(false);
    setBusy(true);
    try {
      const updated = await api<Plan>('admin/insurance/plans/' + current.id, {
        method: 'PUT', body: JSON.stringify(body),
      });
      setPlans((rows) => rows.map((plan) => plan.id === updated.id ? updated : plan));
      setSaved(true);
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-5 space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Insurance plan catalog</h2>
        <button type="button" className={engBtnGhost} disabled={busy} onClick={() => {
          if (open) setOpen(false);
          else { setSaved(false); void load(); }
        }}>{open ? 'Close editor' : 'Manage plans'}</button>
      </div>
      {open && (
        <>
          {error && <Notice kind="error">{error}</Notice>}
          {saved && <Notice kind="ok">Plan saved.</Notice>}
          {!current ? (
            busy ? <p>Loading plans…</p> : <button type="button" className={engBtnGhost} onClick={load}>Reload plans</button>
          ) : (
            <>
              <Field label="Plan">
                <select className={engInput} value={selected} onChange={(e) => { setSelected(e.target.value); setSaved(false); setError(''); }} disabled={busy}>
                  {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.nameEnglish}</option>)}
                </select>
              </Field>
              <form key={current.id} onSubmit={save} className="grid gap-3 sm:grid-cols-2">
                <Field label="English name"><input className={engInput} name="nameEnglish" defaultValue={current.nameEnglish} maxLength={100} required /></Field>
                <Field label="Odia name"><input className={engInput} name="nameOdia" defaultValue={current.nameOdia} maxLength={100} required /></Field>
                <Field label="Yearly premium (₹)"><input className={engInput} type="number" name="yearlyPremium" min={1} max={1000000} defaultValue={current.yearlyPremium} required /></Field>
                <Field label="Coverage amount (₹)"><input className={engInput} type="number" name="coverAmount" min={1} max={1000000000} defaultValue={current.coverAmount} required /></Field>
                <Field label="Coverage description"><textarea className={engInput} name="description" maxLength={300} defaultValue={current.description} required /></Field>
                <Field label="Display order"><input className={engInput} type="number" name="sortOrder" min={0} max={100} defaultValue={current.sortOrder} required /></Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" defaultChecked={current.isPublished} /> Published in mobile app</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPopular" defaultChecked={current.isPopular} /> Show as recommended</label>
                <div><button className={engBtnPrimary} disabled={busy}>{busy ? 'Saving…' : 'Save plan'}</button></div>
              </form>
            </>
          )}
        </>
      )}
    </Card>
  );
}
