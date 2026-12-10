'use client';
import { useState } from 'react';
import { Check, Search, Shield, X } from 'lucide-react';
import { PageHeader, Card, Status, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Notice, engInput, stickyTh, TableSkeleton, EmptyState, IconAction } from '@/components/engagement';
import { useList } from '@/lib/useList';
import { useUrlSearch } from '@/lib/useUrlSearch';
import { api } from '@/lib/client';
import PlanCatalog from './plan-catalog';

type InsuranceRow = {
  id: string;
  planId: string;
  planName: string;
  yearlyPremium: number;
  policyNumber: string;
  fullName: string;
  aadhaarLast4: string;
  team: string | null;
  artistRole: string | null;
  nomineeName: string;
  nomineeRelation: string;
  status: 'pending' | 'active' | 'rejected';
  validUntil: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
    myVillage: { name: string; district: string; pin: string | null } | null;
  };
};

export default function InsurancePage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  useUrlSearch(setSearch, setPage);
  const { data, error, loading, reload } = useList<InsuranceRow>('admin/insurance', { page, search, status });
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  async function setPolicyStatus(row: InsuranceRow, nextStatus: 'active' | 'rejected') {
    setErr('');
    setOk('');
    try {
      await api(`admin/insurance/${row.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOk(`Policy ${row.policyNumber} marked ${nextStatus}.`);
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  return (
    <>
      <PageHeader
        title="Insurance & KYC"
        sub="Jatra Kalyan Bima applications, policy numbers, Aadhaar verification, and nominee details."
      />

      <PlanCatalog />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-placeholder" />
          <input
            className={`${engInput} pl-9`}
            placeholder="Search policy #, name or phone…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className={`${engInput} w-auto`}
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          aria-label="Filter policy status"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending review</option>
          <option value="active">Active</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {err && <div className="mb-4"><Notice kind="error">{err}</Notice></div>}
      {ok && <div className="mb-4"><Notice kind="ok">{ok}</Notice></div>}

      <Card className="overflow-x-auto">
        {error ? (
          <div className="p-5"><Notice kind="error">{error}</Notice></div>
        ) : loading && !data ? (
          <table className="w-full min-w-[960px]">
            <thead>
              <tr>
                <th className={stickyTh}>Policy &amp; Plan</th>
                <th className={stickyTh}>Applicant / User</th>
                <th className={stickyTh}>Team &amp; Role</th>
                <th className={stickyTh}>Nominee</th>
                <th className={stickyTh}>Status</th>
                <th className={stickyTh}>Valid Until</th>
                <th className={`${stickyTh} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody><TableSkeleton cols={7} /></tbody>
          </table>
        ) : !data?.items.length ? (
          <EmptyState
            icon={<Shield className="h-6 w-6" />}
            title="No insurance applications yet"
            hint="KYC applications submitted in the mobile app's Jatra Kalyan Bima section will appear here."
          />
        ) : (
          <table className="w-full min-w-[960px]">
            <thead>
              <tr>
                <th className={stickyTh}>Policy &amp; Plan</th>
                <th className={stickyTh}>Applicant / User</th>
                <th className={stickyTh}>Team &amp; Role</th>
                <th className={stickyTh}>Nominee</th>
                <th className={stickyTh}>Status</th>
                <th className={stickyTh}>Valid Until</th>
                <th className={`${stickyTh} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.id} className="border-t border-line hover:bg-subtle/40">
                  <td className={td}>
                    <div className="font-mono text-xs font-semibold text-ink">{row.policyNumber}</div>
                    <div className="text-xs text-muted">{row.planName} · ₹{row.yearlyPremium}/yr</div>
                  </td>
                  <td className={td}>
                    <div className="font-medium text-ink">{row.fullName}</div>
                    <div className="text-xs text-muted">
                      {row.user.phone}{row.user.email ? ` · ${row.user.email}` : ''}
                    </div>
                    <div className="text-xs text-placeholder">
                      Aadhaar: XXXX-XXXX-{row.aadhaarLast4}
                      {row.user.myVillage ? ` · ${row.user.myVillage.name}, ${row.user.myVillage.district}` : ''}
                    </div>
                  </td>
                  <td className={td}>
                    <div className="text-ink">{row.team ?? '—'}</div>
                    <div className="text-xs capitalize text-muted">{row.artistRole ?? '—'}</div>
                  </td>
                  <td className={td}>
                    <div className="text-ink">{row.nomineeName}</div>
                    <div className="text-xs text-muted">{row.nomineeRelation}</div>
                  </td>
                  <td className={td}><Status value={row.status} /></td>
                  <td className={`${td} whitespace-nowrap text-xs text-muted`}>
                    <div>{row.validUntil}</div>
                    <div className="text-[11px] text-placeholder">Applied {new Date(row.createdAt).toLocaleDateString('en-IN')}</div>
                  </td>
                  <td className={`${td} text-right`}>
                    <div className="inline-flex items-center gap-1">
                      {row.status !== 'active' && (
                        <IconAction label="Approve policy" onClick={() => setPolicyStatus(row, 'active')}>
                          <Check className="h-4 w-4 text-ok" />
                        </IconAction>
                      )}
                      {row.status !== 'rejected' && (
                        <IconAction label="Reject policy" tone="danger" onClick={() => setPolicyStatus(row, 'rejected')}>
                          <X className="h-4 w-4" />
                        </IconAction>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
      </Card>
    </>
  );
}
