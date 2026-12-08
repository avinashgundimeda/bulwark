import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, Globe, ShieldCheck } from 'lucide-react';
import { computeLaunchVerdict } from '../../data/checkMetadata';
import {
  AssessmentStatusBadge,
  FindingStatusBadge,
  LaunchVerdictBadge,
  SeverityBadge,
  formatRelativeDate,
} from '../../components/shared/VerdictBadge';
import { Badge, Button, Surface } from '../../components/ui/Primitives';
import { apiRequest } from '../../services/api';
import { usePortalData } from './usePortalData';
import type {
  ApplicationRecord,
  AssessmentRequestRecord,
  ReportRecord,
  VulnerabilityRecord,
} from '../../types/bulwark';

export const PortalApplicationsPage: React.FC = () => {
  const { data, loading, error } = usePortalData();

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading applications…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const { applications, assessments, vulnerabilities } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">My applications</h1>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
            Applications registered under your account and their current security readiness.
          </p>
        </div>
        <Link to="/portal/submit-website">
          <Button>
            <Globe className="w-4 h-4" />
            Test a website
          </Button>
        </Link>
      </div>

      {applications.length === 0 ? (
        <Surface className="p-10 text-center space-y-3">
          <ShieldCheck className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
          <h2 className="text-[16px] font-semibold">No applications submitted yet</h2>
          <p className="text-[13px] text-[var(--color-text-secondary)] max-w-md mx-auto">
            Submit your website URL for an authorized assessment or speak with our team before you deploy.
          </p>
          <div className="pt-2 flex justify-center gap-2.5">
            <Link to="/portal/submit-website">
              <Button size="sm">Test my website</Button>
            </Link>
            <Link to="/portal/talk-to-expert">
              <Button size="sm" variant="secondary">
                Talk to an expert
              </Button>
            </Link>
          </div>
        </Surface>
      ) : (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-inset)] text-[11.5px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Application</th>
                  <th className="py-2.5 px-4">Environment</th>
                  <th className="py-2.5 px-4">Latest assessment</th>
                  <th className="py-2.5 px-4">Security readiness</th>
                  <th className="py-2.5 px-4">Open issues</th>
                  <th className="py-2.5 px-4">Last updated</th>
                  <th className="py-2.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] text-[13px]">
                {applications.map((app) => {
                  const appVulns = vulnerabilities.filter((v) => v.applicationId === app.id);
                  const appAssessments = assessments.filter((a) => a.applicationId === app.id);
                  const latestAsr = appAssessments[0];
                  const stats = computeLaunchVerdict(appVulns);
                  const openCount = stats.openBlockers + stats.openHigh + stats.openMedium;
                  return (
                    <tr key={app.id} className="hover:bg-[var(--color-surface-inset)]">
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/portal/applications/${app.id}`}
                          className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand)]"
                        >
                          {app.name}
                        </Link>
                        <div className="text-[12px] font-mono text-[var(--color-text-muted)] truncate max-w-[240px]">
                          {app.websiteUrl}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone="neutral">{app.environment}</Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {latestAsr ? <AssessmentStatusBadge status={latestAsr.status} /> : <Badge>None</Badge>}
                      </td>
                      <td className="py-3.5 px-4">
                        <LaunchVerdictBadge verdict={stats.verdict} blockers={stats.openBlockers} />
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">{openCount}</td>
                      <td className="py-3.5 px-4 text-[12px] text-[var(--color-text-secondary)] whitespace-nowrap">
                        {formatRelativeDate(app.updatedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link to={`/portal/applications/${app.id}`}>
                          <Button size="sm" variant="secondary">
                            Open
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      )}
    </div>
  );
};

export const PortalApplicationDetailPage: React.FC = () => {
  const { appId } = useParams<{ appId: string }>();
  const [detail, setDetail] = useState<{
    application: ApplicationRecord;
    assessments: AssessmentRequestRecord[];
    vulnerabilities: VulnerabilityRecord[];
    reports: ReportRecord[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!appId) return;
    apiRequest<NonNullable<typeof detail>>(`/api/portal/applications/${appId}`)
      .then((res) => setDetail(res))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [appId]);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading application…</Surface>;
  if (error || !detail) {
    return (
      <Surface className="p-8 text-center max-w-md mx-auto space-y-3">
        <p className="text-[14px] font-medium text-[var(--color-blocker)]">{error ?? 'Application not found.'}</p>
        <Link to="/portal/applications">
          <Button variant="secondary" size="sm">
            Back to My applications
          </Button>
        </Link>
      </Surface>
    );
  }

  const { application, assessments, vulnerabilities, reports } = detail;
  const stats = computeLaunchVerdict(vulnerabilities);

  return (
    <div className="space-y-5">
      <Link
        to="/portal/applications"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        My applications
      </Link>

      <Surface className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] font-semibold text-[var(--color-text-primary)]">{application.name}</h1>
            <LaunchVerdictBadge verdict={stats.verdict} blockers={stats.openBlockers} />
            <Badge tone="neutral">{application.environment}</Badge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--color-text-secondary)]">
            <span className="font-mono inline-flex items-center gap-1">
              {application.websiteUrl}
              <ExternalLink className="w-3 h-3" />
            </span>
            <span>{application.appType}</span>
            {application.builder && <span>Built with {application.builder}</span>}
          </div>
        </div>
        <Link to="/portal/submit-website">
          <Button size="sm">Request new assessment</Button>
        </Link>
      </Surface>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Surface className="lg:col-span-7">
          <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">Vulnerabilities ({vulnerabilities.length})</h2>
            <Link to="/portal/vulnerabilities" className="text-[12px] text-[var(--color-brand)] hover:underline">
              Open remediation view
            </Link>
          </div>
          {vulnerabilities.length === 0 ? (
            <div className="p-6 text-[13px] text-[var(--color-text-muted)]">
              No vulnerabilities recorded for this application yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {vulnerabilities.map((v) => (
                <Link
                  key={v.id}
                  to={`/portal/vulnerabilities?id=${v.id}`}
                  className="block px-5 py-3.5 hover:bg-[var(--color-surface-inset)]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <SeverityBadge severity={v.severity} />
                    <FindingStatusBadge status={v.status} />
                  </div>
                  <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">{v.title}</div>
                  <div className="text-[12px] font-mono text-[var(--color-text-muted)] mt-0.5">{v.whereFound}</div>
                </Link>
              ))}
            </div>
          )}
        </Surface>

        <div className="lg:col-span-5 space-y-5">
          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)]">
              <h2 className="text-[14.5px] font-semibold">Assessment history</h2>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {assessments.map((asr) => (
                <div key={asr.id} className="px-5 py-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[13px] font-medium capitalize">
                      {asr.assessmentType.replace('_', ' ')} ({asr.environment})
                    </div>
                    <div className="text-[11.5px] text-[var(--color-text-muted)]">
                      {formatRelativeDate(asr.createdAt)}
                    </div>
                  </div>
                  <AssessmentStatusBadge status={asr.status} />
                </div>
              ))}
            </div>
          </Surface>

          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)]">
              <h2 className="text-[14.5px] font-semibold">Published reports ({reports.length})</h2>
            </div>
            {reports.length === 0 ? (
              <div className="p-5 text-[12.5px] text-[var(--color-text-muted)]">
                Reports will appear here once an assessment is completed.
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border)]">
                {reports.map((rep) => (
                  <Link
                    key={rep.id}
                    to="/portal/reports"
                    className="block px-5 py-3.5 hover:bg-[var(--color-surface-inset)]"
                  >
                    <div className="text-[13px] font-medium text-[var(--color-text-primary)]">{rep.title}</div>
                    <div className="text-[11.5px] text-[var(--color-text-muted)] mt-0.5">
                      Published {formatRelativeDate(rep.publishedAt)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Surface>
        </div>
      </div>
    </div>
  );
};
