import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe, MessageSquare, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { computeLaunchVerdict } from '../../data/checkMetadata';
import {
  AssessmentStatusBadge,
  EnquiryStatusBadge,
  LaunchVerdictBadge,
  SeverityBadge,
  formatRelativeDate,
} from '../../components/shared/VerdictBadge';
import { Button, Surface } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from './usePortalData';

export const PortalOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const { data, loading, error } = usePortalData();

  if (loading) {
    return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading your security portal…</Surface>;
  }
  if (error || !data) {
    return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error ?? 'Failed to load.'}</Surface>;
  }

  const { applications, assessments, vulnerabilities, enquiries, recentActivity } = data;
  const isNewCustomer = applications.length === 0 && assessments.length === 0;

  if (isNewCustomer) {
    return (
      <div className="space-y-6 max-w-[920px]">
        <Surface className="p-7 sm:p-8 space-y-6">
          <div className="space-y-2 max-w-[600px]">
            <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
              Welcome, {user?.name}
            </span>
            <h1 className="text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Let’s make your application safer.
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[var(--color-text-secondary)]">
              Submit your website for a security assessment or talk to our team about your security requirements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Surface className="p-5 flex flex-col justify-between gap-4 border-[var(--color-brand-border)] bg-[var(--color-brand-subtle)]/35">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-[var(--radius-md)] bg-[var(--color-brand)] text-white flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="text-[11.5px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
                  Option A
                </div>
                <h2 className="text-[16px] font-semibold text-[var(--color-text-primary)]">Test my website</h2>
                <p className="text-[13px] text-[var(--color-text-secondary)] leading-relaxed">
                  Register your web app or API, select your environment and assessment type, confirm authorization, and
                  track your report.
                </p>
              </div>
              <Link to="/portal/submit-website">
                <Button className="w-full">
                  Submit website for testing
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </Surface>

            <Surface className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-[var(--radius-md)] bg-[var(--color-dark)] text-white flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="text-[11.5px] font-mono uppercase tracking-wider text-[var(--color-text-muted)] font-semibold">
                  Option B
                </div>
                <h2 className="text-[16px] font-semibold text-[var(--color-text-primary)]">Talk to an expert</h2>
                <p className="text-[13px] text-[var(--color-text-secondary)] leading-relaxed">
                  Not ready to submit a URL? Describe what you are building and get guidance on scope, manual audits,
                  or pre-launch prep.
                </p>
              </div>
              <Link to="/portal/talk-to-expert">
                <Button variant="secondary" className="w-full">
                  Send consultation request
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </Surface>
          </div>
        </Surface>

        {enquiries.length > 0 && (
          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <h2 className="text-[14.5px] font-semibold">Your consultation enquiries</h2>
              <Link to="/portal/enquiries" className="text-[12.5px] text-[var(--color-brand)] hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {enquiries.map((enq) => (
                <Link key={enq.id} to="/portal/enquiries" className="block px-5 py-3.5 hover:bg-[var(--color-surface-inset)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-[var(--color-text-muted)]">{enq.enquiryCode}</span>
                    <EnquiryStatusBadge status={enq.status} />
                  </div>
                  <div className="mt-1 text-[13.5px] font-medium text-[var(--color-text-primary)]">{enq.subject}</div>
                </Link>
              ))}
            </div>
          </Surface>
        )}
      </div>
    );
  }

  const activeAssessments = assessments.filter((a) =>
    ['submitted', 'pending_approval', 'scheduled', 'in_progress'].includes(a.status),
  );
  const completedAssessments = assessments.filter((a) => a.status === 'completed');
  const openVulns = vulnerabilities.filter((v) => v.status === 'open' || v.status === 'retest_requested');
  const criticalVulns = openVulns.filter((v) => v.severity === 'blocker');
  const verifiedFixes = vulnerabilities.filter((v) => v.status === 'verified_fixed');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
            Track your applications, assessment requests, open vulnerabilities, and verified fixes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/portal/talk-to-expert">
            <Button variant="secondary">
              <MessageSquare className="w-4 h-4" />
              Talk to an expert
            </Button>
          </Link>
          <Link to="/portal/submit-website">
            <Button>
              <Globe className="w-4 h-4" />
              Test my website
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Applications', value: applications.length, tone: 'text-[var(--color-text-primary)]' },
          { label: 'Active assessments', value: activeAssessments.length, tone: 'text-[var(--color-brand)]' },
          { label: 'Completed', value: completedAssessments.length, tone: 'text-[var(--color-text-primary)]' },
          {
            label: 'Open findings',
            value: openVulns.length,
            tone: openVulns.length > 0 ? 'text-[var(--color-warning)]' : 'text-[var(--color-verified)]',
          },
          {
            label: 'Critical findings',
            value: criticalVulns.length,
            tone: criticalVulns.length > 0 ? 'text-[var(--color-blocker)]' : 'text-[var(--color-verified)]',
          },
          { label: 'Verified fixes', value: verifiedFixes.length, tone: 'text-[var(--color-verified)]' },
        ].map((stat) => (
          <Surface key={stat.label} className="p-3.5">
            <div className="text-[11.5px] text-[var(--color-text-secondary)]">{stat.label}</div>
            <div className={`mt-1 text-[22px] font-semibold tabular-nums ${stat.tone}`}>{stat.value}</div>
          </Surface>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Applications & Assessments */}
        <div className="xl:col-span-7 space-y-5">
          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <h2 className="text-[14.5px] font-semibold">Registered applications</h2>
              <Link to="/portal/applications" className="text-[12.5px] text-[var(--color-brand)] hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {applications.map((app) => {
                const appVulns = vulnerabilities.filter((v) => v.applicationId === app.id);
                const stats = computeLaunchVerdict(appVulns);
                return (
                  <Link
                    key={app.id}
                    to={`/portal/applications/${app.id}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--color-surface-inset)] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">{app.name}</div>
                      <div className="text-[12px] font-mono text-[var(--color-text-muted)] truncate">
                        {app.websiteUrl} · {app.environment}
                      </div>
                    </div>
                    <LaunchVerdictBadge verdict={stats.verdict} blockers={stats.openBlockers} />
                  </Link>
                );
              })}
            </div>
          </Surface>

          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <h2 className="text-[14.5px] font-semibold">Recent assessments</h2>
              <Link to="/portal/assessments" className="text-[12.5px] text-[var(--color-brand)] hover:underline">
                Manage assessments
              </Link>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {assessments.slice(0, 4).map((asr) => (
                <div key={asr.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[var(--color-text-primary)]">{asr.appName}</div>
                    <div className="text-[12px] text-[var(--color-text-muted)]">
                      {asr.assessmentType.replace('_', ' ')} · {asr.environment} · {formatRelativeDate(asr.createdAt)}
                    </div>
                  </div>
                  <AssessmentStatusBadge status={asr.status} />
                </div>
              ))}
            </div>
          </Surface>
        </div>

        {/* Right: Critical findings & Activity */}
        <div className="xl:col-span-5 space-y-5">
          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <h2 className="text-[14.5px] font-semibold">Priority open vulnerabilities</h2>
              <Link to="/portal/vulnerabilities" className="text-[12.5px] text-[var(--color-brand)] hover:underline">
                All findings
              </Link>
            </div>
            {openVulns.length === 0 ? (
              <div className="p-6 text-center">
                <ShieldCheck className="w-7 h-7 text-[var(--color-verified)] mx-auto mb-1.5" />
                <p className="text-[13.5px] font-medium">No open vulnerabilities</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border)]">
                {openVulns.slice(0, 4).map((v) => (
                  <Link
                    key={v.id}
                    to={`/portal/vulnerabilities?id=${v.id}`}
                    className="block px-5 py-3.5 hover:bg-[var(--color-surface-inset)]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <SeverityBadge severity={v.severity} />
                      <span className="text-[11.5px] text-[var(--color-text-muted)]">{v.appName}</span>
                    </div>
                    <p className="text-[13px] font-medium text-[var(--color-text-primary)]">{v.title}</p>
                  </Link>
                ))}
              </div>
            )}
          </Surface>

          <Surface>
            <div className="px-5 py-3.5 border-b border-[var(--color-border)]">
              <h2 className="text-[14.5px] font-semibold">Recent activity</h2>
            </div>
            {recentActivity.length === 0 ? (
              <div className="p-5 text-[12.5px] text-[var(--color-text-muted)]">No activity recorded yet.</div>
            ) : (
              <div className="divide-y divide-[var(--color-border)]">
                {recentActivity.slice(0, 5).map((act) => (
                  <div key={act.id} className="px-5 py-3">
                    <p className="text-[12.5px] text-[var(--color-text-primary)]">{act.summary}</p>
                    <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                      {formatRelativeDate(act.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Surface>
        </div>
      </div>

      {/* Keep ShieldAlert import referenced cleanly */}
      {criticalVulns.length > 0 && (
        <div className="p-3.5 rounded-[var(--radius-lg)] bg-[var(--color-blocker-bg)] border border-[var(--color-blocker-border)] flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--color-blocker)]">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            You have {criticalVulns.length} critical finding{criticalVulns.length === 1 ? '' : 's'} blocking launch.
          </span>
          <Link to="/portal/vulnerabilities">
            <Button size="sm" variant="destructive">
              Review & fix
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
};
