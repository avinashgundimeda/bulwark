import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight } from 'lucide-react';
import {
  AssessmentStatusBadge,
  EnquiryStatusBadge,
  formatRelativeDate,
} from '../../components/shared/VerdictBadge';
import { Surface } from '../../components/ui/Primitives';
import { apiRequest } from '../../services/api';
import { useAdminData } from './useAdminData';

interface AnalyticsSummary {
  totalPageViews: number;
  totalCtaClicks: number;
  topPages: Array<{ path: string; views: number }>;
  topCtas: Array<{ label: string; clicks: number }>;
  avgLoadMs: number | null;
  avgTtfbMs: number | null;
  viewportBreakdown: Array<{ viewport: string; cnt: number }>;
}

export const AdminOverviewPage: React.FC = () => {
  const { data, loading, error } = useAdminData();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    apiRequest<AnalyticsSummary>('/api/admin/analytics')
      .then(setAnalytics)
      .catch(() => setAnalytics(null));
  }, []);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading admin overview…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const { applications, assessments, vulnerabilities, enquiries, auditLogs } = data;
  const pendingAssessments = assessments.filter((a) => ['submitted', 'pending_approval'].includes(a.status));
  const openEnquiries = enquiries.filter((e) => !['resolved', 'closed'].includes(e.status));
  const retestRequests = vulnerabilities.filter((v) => v.status === 'retest_requested');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Platform operations overview</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Manage incoming website assessment requests, customer enquiries, retest verifications, pricing, and team
          profiles.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Surface className="p-4">
          <div className="text-[12px] text-[var(--color-text-secondary)]">Pending assessment approvals</div>
          <div className="mt-1 text-[24px] font-semibold tabular-nums text-[var(--color-warning)]">
            {pendingAssessments.length}
          </div>
        </Surface>
        <Surface className="p-4">
          <div className="text-[12px] text-[var(--color-text-secondary)]">Open customer enquiries</div>
          <div className="mt-1 text-[24px] font-semibold tabular-nums text-[var(--color-brand)]">
            {openEnquiries.length}
          </div>
        </Surface>
        <Surface className="p-4">
          <div className="text-[12px] text-[var(--color-text-secondary)]">Retests awaiting verification</div>
          <div className="mt-1 text-[24px] font-semibold tabular-nums text-[var(--color-blocker)]">
            {retestRequests.length}
          </div>
        </Surface>
        <Surface className="p-4">
          <div className="text-[12px] text-[var(--color-text-secondary)]">Registered applications</div>
          <div className="mt-1 text-[24px] font-semibold tabular-nums">{applications.length}</div>
        </Surface>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Surface className="xl:col-span-6">
          <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">Recent assessment requests</h2>
            <Link
              to="/admin/assessments"
              className="inline-flex items-center gap-1 text-[12.5px] text-[var(--color-brand)] hover:underline"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {assessments.slice(0, 5).map((asr) => (
              <div key={asr.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold">{asr.appName}</div>
                  <div className="text-[12px] text-[var(--color-text-secondary)] truncate">
                    {asr.customerName} ({asr.environment}) · {asr.websiteUrl}
                  </div>
                </div>
                <AssessmentStatusBadge status={asr.status} />
              </div>
            ))}
          </div>
        </Surface>

        <Surface className="xl:col-span-6">
          <div className="px-5 py-3.5 border-b border-[var(--color-border)] flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">Recent customer enquiries</h2>
            <Link
              to="/admin/enquiries"
              className="inline-flex items-center gap-1 text-[12.5px] text-[var(--color-brand)] hover:underline"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {enquiries.slice(0, 5).map((enq) => (
              <div key={enq.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--color-text-muted)]">{enq.enquiryCode}</span>
                    <span className="text-[13.5px] font-semibold truncate">{enq.subject}</span>
                  </div>
                  <div className="text-[12px] text-[var(--color-text-secondary)]">
                    {enq.name} ({enq.email}) · {enq.category}
                  </div>
                </div>
                <EnquiryStatusBadge status={enq.status} />
              </div>
            ))}
          </div>
        </Surface>
      </div>

      {/* Consent-Gated Website Traffic & Performance Monitoring */}
      <Surface className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--color-brand)]" />
            <h2 className="text-[14.5px] font-semibold">Website analytics & performance monitoring</h2>
          </div>
          <span className="text-[11.5px] font-mono text-[var(--color-text-muted)]">
            Consent-gated · First-party SQLite telemetry
          </span>
        </div>

        {!analytics ? (
          <p className="text-[12.5px] text-[var(--color-text-muted)]">Loading analytics summary…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
              <div className="text-[11.5px] text-[var(--color-text-muted)]">Consented page views</div>
              <div className="mt-1 text-[20px] font-semibold tabular-nums">{analytics.totalPageViews}</div>
            </div>
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
              <div className="text-[11.5px] text-[var(--color-text-muted)]">CTA interactions</div>
              <div className="mt-1 text-[20px] font-semibold tabular-nums">{analytics.totalCtaClicks}</div>
            </div>
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
              <div className="text-[11.5px] text-[var(--color-text-muted)]">Avg page load time</div>
              <div className="mt-1 text-[20px] font-semibold tabular-nums">
                {analytics.avgLoadMs !== null ? `${analytics.avgLoadMs} ms` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
              <div className="text-[11.5px] text-[var(--color-text-muted)]">Avg TTFB</div>
              <div className="mt-1 text-[20px] font-semibold tabular-nums">
                {analytics.avgTtfbMs !== null ? `${analytics.avgTtfbMs} ms` : '—'}
              </div>
            </div>
          </div>
        )}

        {analytics && analytics.topPages.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-[12.5px]">
            <div>
              <div className="font-semibold text-[var(--color-text-primary)] mb-1.5">Top routes</div>
              <div className="space-y-1">
                {analytics.topPages.map((p) => (
                  <div key={p.path} className="flex justify-between font-mono text-[var(--color-text-secondary)]">
                    <span>{p.path}</span>
                    <span className="tabular-nums">{p.views}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="font-semibold text-[var(--color-text-primary)] mb-1.5">Device breakdown</div>
              <div className="space-y-1">
                {analytics.viewportBreakdown.map((v) => (
                  <div key={v.viewport} className="flex justify-between font-mono text-[var(--color-text-secondary)]">
                    <span className="capitalize">{v.viewport}</span>
                    <span className="tabular-nums">{v.cnt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Surface>

      <Surface>
        <div className="px-5 py-3.5 border-b border-[var(--color-border)]">
          <h2 className="text-[14.5px] font-semibold">Platform audit log</h2>
        </div>
        <div className="divide-y divide-[var(--color-border)]">
          {auditLogs.slice(0, 8).map((log) => (
            <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="text-[13px]">
                <span className="font-medium text-[var(--color-text-primary)]">{log.actorName}</span>{' '}
                <span className="text-[var(--color-text-secondary)]">— {log.summary}</span>
              </div>
              <span className="text-[11.5px] font-mono text-[var(--color-text-muted)] shrink-0">
                {formatRelativeDate(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
};
