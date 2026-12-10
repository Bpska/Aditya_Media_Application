'use client';
import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { PageHeader, Card, ConfirmDialog, th, td } from '@/components/ui';
import { Field, Notice, engInput, engBtnPrimary, TableSkeleton, EmptyState } from '@/components/engagement';
import { api } from '@/lib/client';

type StaffMember = { id: string; phone: string; name: string | null; role: string; createdAt?: string };

export default function StaffPage() {
  const [list, setList] = useState<StaffMember[] | null>(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'editor' | 'admin'>('editor');
  const [busy, setBusy] = useState(false);

  const [pending, setPending] = useState<{ staff: StaffMember; role: string } | null>(null);

  const load = useCallback(() => {
    setErr('');
    api<StaffMember[]>('admin/staff')
      .then(setList)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    const raw = phone.trim();
    const normalized = /^\d{10}$/.test(raw) ? `+91${raw}` : raw;
    setBusy(true);
    try {
      await api('admin/staff', { method: 'POST', body: JSON.stringify({ phone: normalized, role }) });
      setPhone('');
      setOk(`Granted ${role} access to ${normalized}.`);
      load();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmRoleChange() {
    if (!pending) return;
    setErr('');
    setOk('');
    try {
      await api(`admin/staff/${pending.staff.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: pending.role }),
      });
      setOk(
        pending.role === 'user'
          ? `Removed admin access for ${pending.staff.name ?? pending.staff.phone}.`
          : `Updated ${pending.staff.name ?? pending.staff.phone} to ${pending.role}.`,
      );
      load();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader title="Staff Management" sub="Manage editors, admins, and dashboard permissions." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-x-auto lg:col-span-2">
          {err && <div className="p-4"><Notice kind="error">{err}</Notice></div>}
          {ok && <div className="px-4 pt-4"><Notice kind="ok">{ok}</Notice></div>}

          {list === null ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>Staff member</th>
                  <th className={th}>Phone</th>
                  <th className={th}>Role</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody><TableSkeleton cols={4} /></tbody>
            </table>
          ) : list.length === 0 ? (
            <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="No staff accounts" hint="Promote an app user on the right to grant editor or admin access." />
          ) : (
            <table className="w-full min-w-[560px]">
              <thead>
                <tr>
                  <th className={th}>Staff member</th>
                  <th className={th}>Phone</th>
                  <th className={th}>Role</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} className="border-t border-line hover:bg-subtle/40">
                    <td className={`${td} font-medium text-ink`}>{s.name ?? 'Unnamed staff'}</td>
                    <td className={`${td} font-mono text-xs text-muted`}>{s.phone}</td>
                    <td className={td}>
                      {s.role === 'superadmin' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-text">
                          <ShieldCheck className="h-3.5 w-3.5" /> Superadmin
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium capitalize text-ink">
                          {s.role}
                        </span>
                      )}
                    </td>
                    <td className={`${td} text-right`}>
                      {s.role === 'superadmin' ? (
                        <span className="text-xs text-placeholder">Protected</span>
                      ) : (
                        <select
                          className={`${engInput} w-auto py-1`}
                          value={s.role}
                          onChange={(e) => setPending({ staff: s, role: e.target.value })}
                          aria-label={`Change role for ${s.name ?? s.phone}`}
                        >
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                          <option value="user">Remove access</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="h-fit p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">Add staff member</h2>
          <form onSubmit={addStaff} className="space-y-4">
            <Field label="Phone number" hint="User must have signed in to the app at least once.">
              <input
                className={engInput}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91XXXXXXXXXX"
                required
              />
            </Field>
            <Field label="Role">
              <select
                className={engInput}
                value={role}
                onChange={(e) => setRole(e.target.value as 'editor' | 'admin')}
              >
                <option value="editor">Editor (content &amp; media)</option>
                <option value="admin">Admin (content, users, moderation, rewards)</option>
              </select>
            </Field>
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <UserPlus className="h-4 w-4" />
              {busy ? 'Adding…' : 'Grant access'}
            </button>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={!!pending}
        title={
          pending?.role === 'user'
            ? `Remove staff access for ${pending.staff.name ?? pending.staff.phone}?`
            : `Change role to ${pending?.role}?`
        }
        description={
          pending?.role === 'user'
            ? 'They will lose access to the admin dashboard immediately.'
            : `${pending?.staff.name ?? pending?.staff.phone} will immediately gain ${pending?.role} permissions.`
        }
        confirmLabel={pending?.role === 'user' ? 'Remove access' : 'Change role'}
        tone={pending?.role === 'user' ? 'danger' : 'primary'}
        onCancel={() => setPending(null)}
        onConfirm={confirmRoleChange}
      />
    </>
  );
}
