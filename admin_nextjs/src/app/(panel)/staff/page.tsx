'use client';
import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, RotateCcw, Save, ShieldCheck, SlidersHorizontal, UserPlus } from 'lucide-react';
import { PageHeader, Card, ConfirmDialog, th, td } from '@/components/ui';
import {
  Field,
  Notice,
  engInput,
  engBtnPrimary,
  engBtnGhost,
  TableSkeleton,
  EmptyState,
} from '@/components/engagement';
import { api } from '@/lib/client';
import {
  ALL_AREAS,
  STAFF_FEATURE_GROUPS,
  defaultAreasForRole,
  type Area,
} from '@/lib/rbac';

type StaffMember = {
  id: string;
  phone: string;
  name: string | null;
  role: string;
  createdAt?: string;
};

type PermissionsMap = Record<string, Area[]>;

export default function StaffPage() {
  const [list, setList] = useState<StaffMember[] | null>(null);
  const [permsMap, setPermsMap] = useState<PermissionsMap>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftAreas, setDraftAreas] = useState<Area[]>([]);
  const [savingPerms, setSavingPerms] = useState(false);

  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'editor' | 'admin'>('editor');
  const [newStaffAreas, setNewStaffAreas] = useState<Area[]>(() => defaultAreasForRole('editor'));
  const [busy, setBusy] = useState(false);

  const [pending, setPending] = useState<{ staff: StaffMember; role: string } | null>(null);

  const load = useCallback(() => {
    setErr('');
    Promise.all([
      api<StaffMember[]>('admin/staff'),
      api<Record<string, unknown>>('admin/settings').catch(() => ({} as Record<string, unknown>)),
    ])
      .then(([staffList, settings]) => {
        setList(staffList);
        const raw = settings['staff.permissions'];
        const parsed: PermissionsMap = {};
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          for (const [uid, arr] of Object.entries(raw as Record<string, unknown>)) {
            if (Array.isArray(arr)) {
              parsed[uid] = arr.filter((x): x is Area => typeof x === 'string');
            }
          }
        }
        setPermsMap(parsed);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selectedStaff = list?.find((s) => s.id === selectedId) ?? null;

  function openAccessEditor(staff: StaffMember) {
    setSelectedId(staff.id);
    const custom = permsMap[staff.id];
    setDraftAreas(custom ? [...custom] : defaultAreasForRole(staff.role));
    setOk('');
    setErr('');
  }

  function toggleArea(area: Area) {
    setDraftAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area],
    );
  }

  async function savePermissions() {
    if (!selectedStaff) return;
    setSavingPerms(true);
    setErr('');
    setOk('');
    try {
      const nextMap: PermissionsMap = {
        ...permsMap,
        [selectedStaff.id]: draftAreas,
      };
      await api('admin/settings/staff.permissions', {
        method: 'PUT',
        body: JSON.stringify({ value: nextMap }),
      });
      setPermsMap(nextMap);
      setOk(
        `Saved ${draftAreas.length} feature permissions for ${selectedStaff.name ?? selectedStaff.phone}.`,
      );
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setSavingPerms(false);
    }
  }

  async function resetToRoleDefault() {
    if (!selectedStaff) return;
    setSavingPerms(true);
    setErr('');
    setOk('');
    try {
      const nextMap: PermissionsMap = { ...permsMap };
      delete nextMap[selectedStaff.id];
      await api('admin/settings/staff.permissions', {
        method: 'PUT',
        body: JSON.stringify({ value: nextMap }),
      });
      setPermsMap(nextMap);
      setDraftAreas(defaultAreasForRole(selectedStaff.role));
      setOk(
        `Reset ${selectedStaff.name ?? selectedStaff.phone} to default ${selectedStaff.role} permissions.`,
      );
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setSavingPerms(false);
    }
  }

  function toggleNewStaffArea(area: Area) {
    setNewStaffAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area],
    );
  }

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setOk('');
    const raw = phone.trim();
    const normalized = /^\d{10}$/.test(raw) ? `+91${raw}` : raw;
    setBusy(true);
    try {
      const created = await api<{ id?: string }>('admin/staff', {
        method: 'POST',
        body: JSON.stringify({ phone: normalized, role }),
      });
      if (created?.id) {
        const nextMap: PermissionsMap = {
          ...permsMap,
          [created.id]: newStaffAreas,
        };
        await api('admin/settings/staff.permissions', {
          method: 'PUT',
          body: JSON.stringify({ value: nextMap }),
        });
        setPermsMap(nextMap);
      }
      setPhone('');
      setNewStaffAreas(defaultAreasForRole(role));
      setOk(
        `Granted ${role} access to ${normalized} with ${newStaffAreas.length} selected feature${newStaffAreas.length === 1 ? '' : 's'}.`,
      );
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
      if (pending.role === 'user' && selectedId === pending.staff.id) {
        setSelectedId(null);
      }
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

  const totalFeatures = STAFF_FEATURE_GROUPS.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management & Feature Access"
        sub="Manage editors, admins, and grant or revoke access to every individual Admin Panel function."
      />

      {err && <Notice kind="error">{err}</Notice>}
      {ok && <Notice kind="ok">{ok}</Notice>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-x-auto lg:col-span-2">
          {list === null ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={th}>Staff member</th>
                  <th className={th}>Phone</th>
                  <th className={th}>Role</th>
                  <th className={th}>Feature access</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody><TableSkeleton cols={5} /></tbody>
            </table>
          ) : list.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="No staff accounts"
              hint="Promote an app user on the right to grant editor or admin access."
            />
          ) : (
            <table className="w-full min-w-[660px]">
              <thead>
                <tr>
                  <th className={th}>Staff member</th>
                  <th className={th}>Phone</th>
                  <th className={th}>Role</th>
                  <th className={th}>Feature access</th>
                  <th className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => {
                  const isSuper = s.role === 'superadmin';
                  const custom = permsMap[s.id];
                  const effectiveCount = isSuper
                    ? totalFeatures
                    : (custom ? custom.length : defaultAreasForRole(s.role).length);
                  const isSelected = selectedId === s.id;
                  return (
                    <tr
                      key={s.id}
                      className={`border-t border-line transition-colors ${
                        isSelected ? 'bg-amber-50/60' : 'hover:bg-subtle/40'
                      }`}
                    >
                      <td className={`${td} font-medium text-ink`}>{s.name ?? 'Unnamed staff'}</td>
                      <td className={`${td} font-mono text-xs text-muted`}>{s.phone}</td>
                      <td className={td}>
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-text">
                            <ShieldCheck className="h-3.5 w-3.5" /> Superadmin
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium capitalize text-ink">
                            {s.role}
                          </span>
                        )}
                      </td>
                      <td className={td}>
                        {isSuper ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            All {totalFeatures} features
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openAccessEditor(s)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                              isSelected
                                ? 'border-[#002970] bg-[#002970] text-white'
                                : 'border-line bg-surface text-ink hover:border-amber hover:text-amber-text'
                            }`}
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            {effectiveCount}/{totalFeatures} {custom ? '(Custom)' : '(Default)'}
                          </button>
                        )}
                      </td>
                      <td className={`${td} text-right`}>
                        {isSuper ? (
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
                  );
                })}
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
            <Field label="Base Role">
              <select
                className={engInput}
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as 'editor' | 'admin';
                  setRole(nextRole);
                  setNewStaffAreas(defaultAreasForRole(nextRole));
                }}
              >
                <option value="editor">Editor (content &amp; media)</option>
                <option value="admin">Admin (content, website, users, moderation, rewards)</option>
              </select>
            </Field>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Features to grant ({newStaffAreas.length}/{totalFeatures})
                </span>
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setNewStaffAreas([...ALL_AREAS])}
                    className="text-amber-text hover:underline"
                  >
                    All
                  </button>
                  <span className="text-line">·</span>
                  <button
                    type="button"
                    onClick={() => setNewStaffAreas([])}
                    className="text-muted hover:text-ink hover:underline"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="max-h-72 space-y-3 overflow-y-auto rounded-lg border border-line bg-subtle/30 p-3">
                {STAFF_FEATURE_GROUPS.map((group) => (
                  <div key={group.group}>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      {group.group}
                    </p>
                    <div className="space-y-1">
                      {group.items.map((feat) => {
                        const checked = newStaffAreas.includes(feat.area);
                        return (
                          <label
                            key={feat.area}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition ${
                              checked
                                ? 'bg-blue-50/70 font-medium text-ink'
                                : 'text-muted hover:bg-surface hover:text-ink'
                            }`}
                          >
                            <span className="truncate">{feat.label}</span>
                            <input
                              type="checkbox"
                              className="h-3.5 w-3.5 shrink-0 accent-[#002970]"
                              checked={checked}
                              onChange={() => toggleNewStaffArea(feat.area)}
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <button disabled={busy} className={`w-full ${engBtnPrimary}`}>
              <UserPlus className="h-4 w-4" />
              {busy ? 'Adding…' : `Grant access (${newStaffAreas.length} features)`}
            </button>
          </form>
        </Card>
      </div>

      {/* All Admin Panel Functions — Per-Staff Access Control Matrix */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <CheckSquare className="h-4 w-4 text-amber" />
              {selectedStaff
                ? `Feature Access for ${selectedStaff.name ?? selectedStaff.phone} (${selectedStaff.role})`
                : `All Admin Panel Functions (${totalFeatures} Features)`}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {selectedStaff
                ? 'Tick or untick any function below to control exactly what this staff member can access in the sidebar and dashboard.'
                : 'Click the Feature Access button next to any Editor or Admin above to customize their permissions across all functions below.'}
            </p>
          </div>

          {selectedStaff && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDraftAreas([...ALL_AREAS])}
                className={engBtnGhost}
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setDraftAreas(defaultAreasForRole('editor'))}
                className={engBtnGhost}
              >
                Editor Preset
              </button>
              <button
                type="button"
                onClick={() => setDraftAreas(defaultAreasForRole('admin'))}
                className={engBtnGhost}
              >
                Admin Preset
              </button>
              <button
                type="button"
                onClick={() => setDraftAreas([])}
                className={engBtnGhost}
              >
                Clear All
              </button>
              {permsMap[selectedStaff.id] && (
                <button
                  type="button"
                  disabled={savingPerms}
                  onClick={() => void resetToRoleDefault()}
                  className={engBtnGhost}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Default
                </button>
              )}
              <button
                type="button"
                disabled={savingPerms}
                onClick={() => void savePermissions()}
                className={engBtnPrimary}
              >
                <Save className="h-4 w-4" />
                {savingPerms ? 'Saving…' : 'Save Feature Access'}
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 space-y-6">
          {STAFF_FEATURE_GROUPS.map((group) => (
            <div key={group.group}>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
                {group.group}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((feat) => {
                  const checked = selectedStaff ? draftAreas.includes(feat.area) : false;
                  const inEditor = defaultAreasForRole('editor').includes(feat.area);
                  const inAdmin = defaultAreasForRole('admin').includes(feat.area);

                  if (selectedStaff) {
                    return (
                      <label
                        key={feat.area}
                        className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                          checked
                            ? 'border-[#002970]/40 bg-blue-50/40'
                            : 'border-line bg-surface hover:border-amber/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">{feat.label}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted">
                            {feat.description}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#002970]"
                          checked={checked}
                          onChange={() => toggleArea(feat.area)}
                        />
                      </label>
                    );
                  }

                  return (
                    <div
                      key={feat.area}
                      className="rounded-xl border border-line bg-surface p-3.5"
                    >
                      <p className="text-sm font-semibold text-ink">{feat.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {feat.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                        {inEditor && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                            Editor
                          </span>
                        )}
                        {inAdmin && (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">
                            Admin
                          </span>
                        )}
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-text">
                          Superadmin
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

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
    </div>
  );
}
