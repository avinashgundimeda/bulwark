import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';
import { PILLAR_BY_ID } from '../../data/checkMetadata';
import { FindingStatusBadge, SeverityBadge, formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Badge, Button, CodeBlock, Modal, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { usePortalData } from './usePortalData';
import type { FindingStatus } from '../../types/bulwark';

export const PortalVulnerabilitiesPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error, reload } = usePortalData();
  const [searchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<'ALL' | FindingStatus>('ALL');
  const [appFilter, setAppFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'));
  const [requestingId, setRequestingId] = useState<string | null>(null);

  const [riskModalId, setRiskModalId] = useState<string | null>(null);
  const [riskReason, setRiskReason] = useState('');
  const [riskError, setRiskError] = useState<string | null>(null);

  const vulnerabilities = data?.vulnerabilities ?? [];
  const applications = data?.applications ?? [];

  const filtered = useMemo(() => {
    const rank = { blocker: 0, high: 1, medium: 2 };
    return vulnerabilities
      .filter((v) => (statusFilter === 'ALL' ? true : v.status === statusFilter))
      .filter((v) => (appFilter === 'ALL' ? true : v.applicationId === appFilter))
      .sort((a, b) => rank[a.severity] - rank[b.severity]);
  }, [vulnerabilities, statusFilter, appFilter]);

  useEffect(() => {
    const paramId = searchParams.get('id');
    if (paramId && vulnerabilities.some((v) => v.id === paramId)) {
      setSelectedId(paramId);
      return;
    }
    if (!selectedId || !filtered.some((v) => v.id === selectedId)) {
      setSelectedId(filtered[0]?.id ?? null);
    }
  }, [filtered, selectedId, searchParams, vulnerabilities]);

  if (loading) {
    return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading vulnerabilities…</Surface>;
  }
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const selected = vulnerabilities.find((v) => v.id === selectedId) ?? filtered[0] ?? null;

  const handleRequestRetest = async (id: string) => {
    setRequestingId(id);
    try {
      await apiRequest(`/api/portal/vulnerabilities/${id}/retest`, { method: 'POST' });
      notify({
        tone: 'success',
        title: 'Retest requested',
        detail: 'Our assessment team has queued this finding for re-verification.',
      });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to request retest.' });
    } finally {
      setRequestingId(null);
    }
  };

  const handleAcceptRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskModalId) return;
    if (riskReason.trim().length < 8) {
      setRiskError('Provide a brief justification (at least 8 characters).');
      return;
    }
    try {
      await apiRequest(`/api/portal/vulnerabilities/${riskModalId}/accept-risk`, {
        method: 'POST',
        body: JSON.stringify({ reason: riskReason }),
      });
      notify({ tone: 'info', title: 'Risk acceptance recorded' });
      setRiskModalId(null);
      setRiskReason('');
      setRiskError(null);
      await reload();
    } catch (err) {
      setRiskError(err instanceof Error ? err.message : 'Unable to record risk acceptance.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">My vulnerabilities</h1>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
            Review findings across your applications, apply remediation steps, and request retesting.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Select aria-label="Filter by app" value={appFilter} onChange={(e) => setAppFilter(e.target.value)}>
            <option value="ALL">All applications</option>
            {applications.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | FindingStatus)}
          >
            <option value="ALL">All statuses</option>
            <option value="open">Open</option>
            <option value="retest_requested">Retest requested</option>
            <option value="verified_fixed">Verified fixed</option>
            <option value="accepted_risk">Accepted risk</option>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Surface className="p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[var(--color-verified)] mx-auto" />
          <p className="text-[14px] font-medium">No findings match this filter</p>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <Surface className="lg:col-span-5 divide-y divide-[var(--color-border)] overflow-hidden">
            {filtered.map((v) => {
              const active = selected?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedId(v.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer block ${
                    active
                      ? 'bg-[var(--color-brand-subtle)]/65 border-l-2 border-l-[var(--color-brand)]'
                      : 'hover:bg-[var(--color-surface-inset)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      <SeverityBadge severity={v.severity} />
                      <span className="text-[11.5px] text-[var(--color-text-secondary)]">{v.appName}</span>
                    </div>
                    <FindingStatusBadge status={v.status} />
                  </div>
                  <p className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">{v.title}</p>
                  <p className="mt-1 text-[11.5px] font-mono text-[var(--color-text-muted)] truncate">
                    {v.whereFound}
                  </p>
                </button>
              );
            })}
          </Surface>

          {selected && (
            <Surface className="lg:col-span-7 p-6 space-y-5">
              <div className="space-y-1.5 pb-4 border-b border-[var(--color-border)]">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={selected.severity} />
                  <FindingStatusBadge status={selected.status} />
                  <Badge tone="neutral">{PILLAR_BY_ID[selected.category].label}</Badge>
                  <Badge tone="brand">{selected.appName}</Badge>
                </div>
                <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">{selected.title}</h2>
                <p className="text-[12px] font-mono text-[var(--color-text-muted)]">{selected.whereFound}</p>
              </div>

              <div>
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1">
                  Potential impact
                </h3>
                <p className="text-[13.5px] leading-relaxed text-[var(--color-text-primary)]">{selected.plainRisk}</p>
              </div>

              <div>
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1.5">
                  Evidence
                </h3>
                <CodeBlock label="Observed evidence" code={selected.evidenceSnippet} compact />
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Recommended fix
                </h3>
                <ol className="list-decimal pl-5 space-y-1 text-[13px]">
                  {selected.fixSteps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
                {selected.fixCodeSnippet && (
                  <CodeBlock label={selected.fixCodeLabel || 'Remediation code'} code={selected.fixCodeSnippet} />
                )}
              </div>

              {selected.aiFixPrompt && (
                <div className="p-3.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] space-y-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                    AI coding prompt
                  </div>
                  <CodeBlock label="Copy-paste prompt" code={selected.aiFixPrompt} compact />
                </div>
              )}

              {selected.verificationNote && (
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] text-[12.5px]">
                  <strong>Status note:</strong> {selected.verificationNote}
                </div>
              )}

              <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2.5">
                {selected.status === 'open' ? (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => setRiskModalId(selected.id)}>
                      Accept risk with note…
                    </Button>
                    <Button
                      variant="success"
                      loading={requestingId === selected.id}
                      onClick={() => handleRequestRetest(selected.id)}
                    >
                      <RefreshCw className="w-4 h-4" />
                      I fixed this — Request retest
                    </Button>
                  </>
                ) : (
                  <span className="text-[12px] text-[var(--color-text-muted)]">
                    {selected.status === 'retest_requested'
                      ? 'Retest queued — an administrator will verify your fix and update status.'
                      : selected.verifiedAt
                        ? `Updated ${formatRelativeDate(selected.verifiedAt)}`
                        : 'Status updated.'}
                  </span>
                )}
              </div>
            </Surface>
          )}
        </div>
      )}

      <Modal
        open={Boolean(riskModalId)}
        onClose={() => setRiskModalId(null)}
        title="Accept risk"
        description="Document why this finding does not need remediation before launch."
      >
        <form onSubmit={handleAcceptRisk} className="space-y-4">
          <Textarea
            label="Justification"
            rows={3}
            value={riskReason}
            onChange={(e) => {
              setRiskReason(e.target.value);
              setRiskError(null);
            }}
            error={riskError ?? undefined}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRiskModalId(null)}>
              Cancel
            </Button>
            <Button type="submit">Save decision</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
