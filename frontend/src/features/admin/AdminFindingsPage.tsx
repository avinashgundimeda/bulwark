import React, { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { FindingStatusBadge, SeverityBadge } from '../../components/shared/VerdictBadge';
import { Badge, Button, Select, Surface } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { useAdminData } from './useAdminData';
import type { FindingStatus } from '../../types/bulwark';

export const AdminFindingsPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error, reload } = useAdminData();
  const [statusFilter, setStatusFilter] = useState<'ALL' | FindingStatus>('ALL');

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading vulnerabilities…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const filtered = data.vulnerabilities.filter((v) => (statusFilter === 'ALL' ? true : v.status === statusFilter));

  const updateStatus = async (id: string, nextStatus: FindingStatus) => {
    try {
      await apiRequest(`/api/admin/vulnerabilities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify({ tone: 'success', title: `Vulnerability marked ${nextStatus.replace('_', ' ')}` });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to update finding.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Vulnerabilities & retest queue</h1>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
            Verify customer-submitted retest requests and manage vulnerability statuses across all applications.
          </p>
        </div>
        <Select
          aria-label="Filter findings"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | FindingStatus)}
        >
          <option value="ALL">All statuses</option>
          <option value="retest_requested">Retest requested</option>
          <option value="open">Open</option>
          <option value="verified_fixed">Verified fixed</option>
          <option value="accepted_risk">Accepted risk</option>
        </Select>
      </div>

      <Surface className="divide-y divide-[var(--color-border)]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-[13px] text-[var(--color-text-muted)]">No matching findings.</div>
        ) : (
          filtered.map((v) => (
            <div key={v.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={v.severity} />
                  <FindingStatusBadge status={v.status} />
                  <Badge tone="neutral">{v.appName}</Badge>
                  {v.customerName && <span className="text-[12px] text-[var(--color-text-muted)]">{v.customerName}</span>}
                </div>
                <div className="text-[14.5px] font-semibold text-[var(--color-text-primary)]">{v.title}</div>
                <div className="text-[12px] font-mono text-[var(--color-text-muted)]">{v.whereFound}</div>
                {v.verificationNote && (
                  <div className="text-[12px] text-[var(--color-text-secondary)]">{v.verificationNote}</div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {v.status !== 'verified_fixed' ? (
                  <Button size="sm" variant="success" onClick={() => updateStatus(v.id, 'verified_fixed')}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify fix
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => updateStatus(v.id, 'open')}>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reopen
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </Surface>
    </div>
  );
};
