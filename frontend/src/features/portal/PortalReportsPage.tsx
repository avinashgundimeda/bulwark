import React, { useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { LaunchVerdictBadge, formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Badge, Button, Select, Surface } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from './usePortalData';

export const PortalReportsPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error } = usePortalData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string>('');

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading reports…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const { reports, vulnerabilities } = data;
  const activeReport = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;
  const compareReport = reports.find((r) => r.id === compareId) ?? null;

  const handleDownloadMd = () => {
    if (!activeReport) return;
    const appVulns = vulnerabilities.filter((v) => v.applicationId === activeReport.applicationId);
    const lines = [
      `# ${activeReport.title}`,
      ``,
      `- **Application:** ${activeReport.appName}`,
      `- **Verdict:** ${activeReport.verdict.toUpperCase()}`,
      `- **Published:** ${formatRelativeDate(activeReport.publishedAt)} by ${activeReport.publishedBy}`,
      `- **Summary:** ${activeReport.summary}`,
      ``,
      `## Metrics`,
      `- Critical blockers open: ${activeReport.openBlockers}`,
      `- High open: ${activeReport.openHigh}`,
      `- Medium open: ${activeReport.openMedium}`,
      `- Verified fixes: ${activeReport.verifiedCount}`,
      ``,
      `## Findings`,
      ...appVulns.map(
        (v) =>
          `### [${v.status.toUpperCase()}] ${v.title} (${v.severity})\n- Location: \`${v.whereFound}\`\n- Impact: ${v.plainRisk}\n`,
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeReport.appName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify({ tone: 'success', title: 'Report exported', detail: 'Downloaded Markdown assessment report.' });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">My reports</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Review published security assessment reports, export PDFs, and track verified fixes.
        </p>
      </div>

      {reports.length === 0 ? (
        <Surface className="p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
          <p className="text-[14px] font-medium">No reports published yet</p>
          <p className="text-[12.5px] text-[var(--color-text-secondary)]">
            Once Bulwark completes an assessment for your application, the report appears here.
          </p>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Surface className="lg:col-span-4 divide-y divide-[var(--color-border)] no-print">
            {reports.map((rep) => {
              const active = activeReport?.id === rep.id;
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setSelectedId(rep.id)}
                  className={`w-full text-left p-4 cursor-pointer block ${
                    active
                      ? 'bg-[var(--color-brand-subtle)]/65 border-l-2 border-l-[var(--color-brand)]'
                      : 'hover:bg-[var(--color-surface-inset)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[12px] font-semibold text-[var(--color-text-secondary)]">{rep.appName}</span>
                    <LaunchVerdictBadge verdict={rep.verdict} blockers={rep.openBlockers} />
                  </div>
                  <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">{rep.title}</div>
                  <div className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
                    Published {formatRelativeDate(rep.publishedAt)}
                  </div>
                </button>
              );
            })}
          </Surface>

          {activeReport && (
            <Surface className="lg:col-span-8 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <LaunchVerdictBadge verdict={activeReport.verdict} blockers={activeReport.openBlockers} />
                    <Badge tone="neutral">{activeReport.appName}</Badge>
                  </div>
                  <h2 className="text-[18px] font-semibold text-[var(--color-text-primary)]">{activeReport.title}</h2>
                  <p className="text-[12px] text-[var(--color-text-muted)] mt-0.5">
                    Published {formatRelativeDate(activeReport.publishedAt)} by {activeReport.publishedBy}
                  </p>
                </div>
                <div className="flex items-center gap-2 no-print shrink-0">
                  <Button variant="secondary" size="sm" onClick={() => window.print()}>
                    <Printer className="w-3.5 h-3.5" />
                    Print / PDF
                  </Button>
                  <Button size="sm" onClick={handleDownloadMd}>
                    <Download className="w-3.5 h-3.5" />
                    Download .md
                  </Button>
                </div>
              </div>

              <p className="text-[13.5px] leading-relaxed text-[var(--color-text-primary)]">{activeReport.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Critical open', activeReport.openBlockers, 'text-[var(--color-blocker)]'],
                  ['High open', activeReport.openHigh, 'text-[var(--color-warning)]'],
                  ['Medium open', activeReport.openMedium, 'text-[var(--color-text-primary)]'],
                  ['Verified fixes', activeReport.verifiedCount, 'text-[var(--color-verified)]'],
                ].map(([label, val, cls]) => (
                  <div
                    key={String(label)}
                    className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]"
                  >
                    <div className="text-[11px] uppercase text-[var(--color-text-muted)]">{label}</div>
                    <div className={`mt-1 text-[18px] font-semibold tabular-nums ${cls}`}>{val}</div>
                  </div>
                ))}
              </div>

              {reports.length > 1 && (
                <div className="pt-4 border-t border-[var(--color-border)] space-y-3 no-print">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold">Compare with another report</span>
                    <Select
                      aria-label="Select report to compare"
                      value={compareId}
                      onChange={(e) => setCompareId(e.target.value)}
                    >
                      <option value="">Select report…</option>
                      {reports
                        .filter((r) => r.id !== activeReport.id)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title}
                          </option>
                        ))}
                    </Select>
                  </div>
                  {compareReport && (
                    <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] text-[12.5px] grid grid-cols-2 gap-4">
                      <div>
                        <div className="font-semibold">{activeReport.title}</div>
                        <div className="text-[var(--color-text-secondary)]">
                          Critical: {activeReport.openBlockers} · Verified: {activeReport.verifiedCount}
                        </div>
                      </div>
                      <div>
                        <div className="font-semibold">{compareReport.title}</div>
                        <div className="text-[var(--color-text-secondary)]">
                          Critical: {compareReport.openBlockers} · Verified: {compareReport.verifiedCount}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Surface>
          )}
        </div>
      )}
    </div>
  );
};
