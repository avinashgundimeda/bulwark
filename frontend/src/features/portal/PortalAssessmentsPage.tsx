import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Globe } from 'lucide-react';
import { ASSESSMENT_TYPE_INFO } from '../../data/checkMetadata';
import { AssessmentStatusBadge, formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Badge, Button, Select, Surface } from '../../components/ui/Primitives';
import { usePortalData } from './usePortalData';
import type { AssessmentStatus } from '../../types/bulwark';

export const PortalAssessmentsPage: React.FC = () => {
  const { data, loading, error } = usePortalData();
  const [statusFilter, setStatusFilter] = useState<'ALL' | AssessmentStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading assessments…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const { assessments, vulnerabilities, reports } = data;
  const filtered = assessments.filter((a) => (statusFilter === 'ALL' ? true : a.status === statusFilter));
  const selected = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">My assessments</h1>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
            Track submitted requests, production approvals, active assessments, and completed findings.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Select
            aria-label="Filter by assessment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AssessmentStatus)}
          >
            <option value="ALL">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="pending_approval">Pending approval</option>
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Link to="/portal/submit-website">
            <Button size="sm">
              <Globe className="w-3.5 h-3.5" />
              New request
            </Button>
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Surface className="p-10 text-center space-y-2">
          <ClipboardCheck className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
          <p className="text-[14px] font-medium">No assessments match this filter</p>
          <Link to="/portal/submit-website" className="inline-block pt-2">
            <Button size="sm">Submit a website for assessment</Button>
          </Link>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Surface className="lg:col-span-5 divide-y divide-[var(--color-border)] overflow-hidden">
            {filtered.map((asr) => {
              const active = selected?.id === asr.id;
              return (
                <button
                  key={asr.id}
                  type="button"
                  onClick={() => setSelectedId(asr.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer block ${
                    active
                      ? 'bg-[var(--color-brand-subtle)]/65 border-l-2 border-l-[var(--color-brand)]'
                      : 'hover:bg-[var(--color-surface-inset)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">{asr.appName}</span>
                    <AssessmentStatusBadge status={asr.status} />
                  </div>
                  <div className="text-[12px] text-[var(--color-text-secondary)]">
                    {ASSESSMENT_TYPE_INFO[asr.assessmentType].label}
                  </div>
                  <div className="mt-1 text-[11.5px] font-mono text-[var(--color-text-muted)]">
                    {asr.environment} · {formatRelativeDate(asr.createdAt)}
                  </div>
                </button>
              );
            })}
          </Surface>

          {selected && (
            <Surface className="lg:col-span-7 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
                <div>
                  <div className="flex items-center gap-2">
                    <AssessmentStatusBadge status={selected.status} />
                    <Badge tone="neutral">{selected.environment}</Badge>
                  </div>
                  <h2 className="mt-2 text-[18px] font-semibold text-[var(--color-text-primary)]">
                    {selected.appName}
                  </h2>
                  <p className="text-[12.5px] font-mono text-[var(--color-text-muted)]">{selected.websiteUrl}</p>
                </div>
                <span className="text-[11.5px] font-mono text-[var(--color-text-muted)]">{selected.id}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
                  <div className="text-[11px] uppercase text-[var(--color-text-muted)]">Assessment scope</div>
                  <div className="mt-0.5 font-medium">{ASSESSMENT_TYPE_INFO[selected.assessmentType].label}</div>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
                  <div className="text-[11px] uppercase text-[var(--color-text-muted)]">Assigned reviewer</div>
                  <div className="mt-0.5 font-medium">{selected.assignedTo || 'Pending assignment'}</div>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
                  <div className="text-[11px] uppercase text-[var(--color-text-muted)]">Authorization</div>
                  <div className="mt-0.5 font-medium">
                    {selected.authorizationConfirmed ? 'Owner confirmed' : 'Unconfirmed'}
                    {selected.environment === 'Production' &&
                      (selected.productionApproved ? ' · Prod approved' : ' · Awaiting prod approval')}
                  </div>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
                  <div className="text-[11px] uppercase text-[var(--color-text-muted)]">Findings linked</div>
                  <div className="mt-0.5 font-medium tabular-nums">
                    {vulnerabilities.filter((v) => v.assessmentRequestId === selected.id).length} recorded
                  </div>
                </div>
              </div>

              {selected.scopeNotes && (
                <div>
                  <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1">
                    Submitted scope notes
                  </h3>
                  <p className="text-[13px] text-[var(--color-text-primary)]">{selected.scopeNotes}</p>
                </div>
              )}

              <div className="pt-3 border-t border-[var(--color-border)] flex flex-wrap gap-2.5">
                <Link to={`/portal/applications/${selected.applicationId}`}>
                  <Button variant="secondary" size="sm">
                    View application
                  </Button>
                </Link>
                {reports.some((r) => r.assessmentRequestId === selected.id) && (
                  <Link to="/portal/reports">
                    <Button size="sm">Open published report</Button>
                  </Link>
                )}
              </div>
            </Surface>
          )}
        </div>
      )}
    </div>
  );
};
