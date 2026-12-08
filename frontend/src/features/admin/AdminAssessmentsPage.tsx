import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Plus } from 'lucide-react';
import { ASSESSMENT_TYPE_INFO } from '../../data/checkMetadata';
import { AssessmentStatusBadge, formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Badge, Button, Input, Modal, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { useAdminData } from './useAdminData';
import type { AssessmentStatus, CheckCategory, Severity } from '../../types/bulwark';

export const AdminAssessmentsPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error, reload } = useAdminData();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [status, setStatus] = useState<AssessmentStatus>('submitted');
  const [assignedTo, setAssignedTo] = useState('');
  const [productionApproved, setProductionApproved] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [findingModalOpen, setFindingModalOpen] = useState(false);
  const [fCategory, setFCategory] = useState<CheckCategory>('db_rules');
  const [fSeverity, setFSeverity] = useState<Severity>('blocker');
  const [fTitle, setFTitle] = useState('');
  const [fWhere, setFWhere] = useState('');
  const [fRisk, setFRisk] = useState('');
  const [fEvidence, setFEvidence] = useState('');
  const [fFix, setFFix] = useState('');

  const assessments = data?.assessments ?? [];
  const staff = (data?.teamMembers ?? []).filter((m) => m.isStaffAssignee);
  const selected = assessments.find((a) => a.id === selectedId) ?? assessments[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    setStatus(selected.status);
    setAssignedTo(selected.assignedTo || '');
    setProductionApproved(selected.productionApproved);
    setAdminNotes(selected.adminNotes || '');
  }, [selected]);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading assessments…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/assessments/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, assignedTo, productionApproved, adminNotes }),
      });
      notify({ tone: 'success', title: 'Assessment updated', detail: 'Customer notified of status update.' });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to update assessment.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddFinding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await apiRequest(`/api/admin/assessments/${selected.id}/findings`, {
        method: 'POST',
        body: JSON.stringify({
          category: fCategory,
          severity: fSeverity,
          title: fTitle,
          whereFound: fWhere,
          plainRisk: fRisk,
          evidenceSnippet: fEvidence,
          fixCodeSnippet: fFix,
        }),
      });
      notify({ tone: 'success', title: 'Finding published to customer portal' });
      setFindingModalOpen(false);
      setFTitle('');
      setFWhere('');
      setFRisk('');
      setFEvidence('');
      setFFix('');
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to add finding.' });
    }
  };

  const handlePublishReport = async () => {
    if (!selected) return;
    try {
      await apiRequest(`/api/admin/assessments/${selected.id}/publish-report`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      notify({
        tone: 'success',
        title: 'Assessment report published',
        detail: `${selected.appName} marked completed and customer notified.`,
      });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to publish report.' });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Assessment requests</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Inspect submitted customer applications, approve production testing, assign assessors, add findings, and
          publish reports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Surface className="lg:col-span-5 divide-y divide-[var(--color-border)] overflow-hidden">
          {assessments.map((asr) => {
            const active = selected?.id === asr.id;
            return (
              <button
                key={asr.id}
                type="button"
                onClick={() => setSelectedId(asr.id)}
                className={`w-full text-left p-4 cursor-pointer block ${
                  active
                    ? 'bg-[var(--color-brand-subtle)]/65 border-l-2 border-l-[var(--color-brand)]'
                    : 'hover:bg-[var(--color-surface-inset)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[14px]">{asr.appName}</span>
                  <AssessmentStatusBadge status={asr.status} />
                </div>
                <div className="text-[12px] text-[var(--color-text-secondary)]">
                  {asr.customerName} · {asr.environment} · {ASSESSMENT_TYPE_INFO[asr.assessmentType].label}
                </div>
                <div className="mt-1 text-[11.5px] font-mono text-[var(--color-text-muted)] truncate">
                  {asr.websiteUrl}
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
                  {selected.authorizationConfirmed && <Badge tone="verified">Authorization confirmed</Badge>}
                </div>
                <h2 className="mt-2 text-[18px] font-semibold">{selected.appName}</h2>
                <p className="text-[12.5px] font-mono text-[var(--color-text-muted)]">{selected.websiteUrl}</p>
                <p className="text-[12px] text-[var(--color-text-secondary)] mt-1">
                  Customer: {selected.customerName} ({selected.customerEmail}) · Submitted{' '}
                  {formatRelativeDate(selected.createdAt)}
                </p>
              </div>
            </div>

            {selected.scopeNotes && (
              <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] text-[13px]">
                <strong>Customer scope notes:</strong> {selected.scopeNotes}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Select
                  label="Assessment status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AssessmentStatus)}
                >
                  <option value="submitted">Submitted</option>
                  <option value="pending_approval">Pending approval</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </Select>

                <Select
                  label="Assigned specialist"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {staff.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </div>

              {selected.environment === 'Production' && (
                <label className="flex items-center gap-2.5 p-3 rounded-[var(--radius-md)] bg-[var(--color-warning-bg)] border border-[var(--color-warning-border)] text-[13px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productionApproved}
                    onChange={(e) => setProductionApproved(e.target.checked)}
                  />
                  <span>Approve safe testing scope for this Production environment</span>
                </label>
              )}

              <Textarea
                label="Internal admin notes (not shown to customer)"
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
              />

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[var(--color-border)]">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setFindingModalOpen(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    Add finding
                  </Button>
                  <Button type="button" variant="success" size="sm" onClick={handlePublishReport}>
                    <FileText className="w-3.5 h-3.5" />
                    Publish report
                  </Button>
                </div>
                <Button type="submit" loading={saving}>
                  <CheckCircle2 className="w-4 h-4" />
                  Save assessment
                </Button>
              </div>
            </form>
          </Surface>
        )}
      </div>

      <Modal
        open={findingModalOpen}
        onClose={() => setFindingModalOpen(false)}
        title={`Add finding for ${selected?.appName ?? ''}`}
        description="Published immediately to the customer’s My Vulnerabilities view."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleAddFinding} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Category" value={fCategory} onChange={(e) => setFCategory(e.target.value as CheckCategory)}>
              <option value="db_rules">Database access rules</option>
              <option value="exposed_secrets">Exposed secrets & keys</option>
              <option value="access_control">Broken access control & IDOR</option>
              <option value="auth_sessions">Auth, JWT & sessions</option>
              <option value="headers_rate_deps">Headers, rate limits & deps</option>
            </Select>
            <Select label="Severity" value={fSeverity} onChange={(e) => setFSeverity(e.target.value as Severity)}>
              <option value="blocker">Critical / Blocker</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
            </Select>
          </div>
          <Input label="Finding title" value={fTitle} onChange={(e) => setFTitle(e.target.value)} required />
          <Input label="Where found (URL / file / route)" value={fWhere} onChange={(e) => setFWhere(e.target.value)} required />
          <Textarea label="Plain-English impact" rows={2} value={fRisk} onChange={(e) => setFRisk(e.target.value)} required />
          <Textarea label="Observed evidence" rows={2} value={fEvidence} onChange={(e) => setFEvidence(e.target.value)} />
          <Textarea label="Recommended fix snippet" rows={3} value={fFix} onChange={(e) => setFFix(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setFindingModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Publish finding</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
