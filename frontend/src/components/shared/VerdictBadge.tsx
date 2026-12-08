import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '../ui/Primitives';
import type {
  AssessmentStatus,
  EnquiryStatus,
  FindingStatus,
  LaunchVerdict,
  Severity,
} from '../../types/bulwark';

export const LaunchVerdictBadge: React.FC<{ verdict: LaunchVerdict; blockers?: number }> = ({
  verdict,
  blockers,
}) => {
  if (verdict === 'ready') {
    return (
      <Badge tone="verified">
        <ShieldCheck className="w-3 h-3" />
        Safe to launch
      </Badge>
    );
  }
  if (verdict === 'needs_review') {
    return (
      <Badge tone="warning">
        <AlertTriangle className="w-3 h-3" />
        Needs review
      </Badge>
    );
  }
  return (
    <Badge tone="blocker">
      <ShieldAlert className="w-3 h-3" />
      {typeof blockers === 'number' ? `Blocked (${blockers} critical)` : 'Blocked'}
    </Badge>
  );
};

export const SeverityBadge: React.FC<{ severity: Severity }> = ({ severity }) => {
  if (severity === 'blocker') return <Badge tone="blocker">Critical</Badge>;
  if (severity === 'high') return <Badge tone="warning">High</Badge>;
  return <Badge tone="neutral">Medium</Badge>;
};

export const FindingStatusBadge: React.FC<{ status: FindingStatus }> = ({ status }) => {
  if (status === 'verified_fixed') {
    return (
      <Badge tone="verified">
        <CheckCircle2 className="w-3 h-3" />
        Verified fixed
      </Badge>
    );
  }
  if (status === 'retest_requested') {
    return (
      <Badge tone="brand">
        <RefreshCw className="w-3 h-3" />
        Retest requested
      </Badge>
    );
  }
  if (status === 'accepted_risk') {
    return <Badge tone="neutral">Risk accepted</Badge>;
  }
  return <Badge tone="blocker">Open</Badge>;
};

export const AssessmentStatusBadge: React.FC<{ status: AssessmentStatus }> = ({ status }) => {
  switch (status) {
    case 'completed':
      return (
        <Badge tone="verified">
          <CheckCircle2 className="w-3 h-3" />
          Completed
        </Badge>
      );
    case 'in_progress':
      return (
        <Badge tone="brand">
          <RefreshCw className="w-3 h-3" />
          In progress
        </Badge>
      );
    case 'scheduled':
      return (
        <Badge tone="brand">
          <Clock className="w-3 h-3" />
          Scheduled
        </Badge>
      );
    case 'pending_approval':
      return (
        <Badge tone="warning">
          <AlertTriangle className="w-3 h-3" />
          Pending approval
        </Badge>
      );
    case 'cancelled':
      return <Badge tone="neutral">Cancelled</Badge>;
    default:
      return <Badge tone="neutral">Submitted</Badge>;
  }
};

export const EnquiryStatusBadge: React.FC<{ status: EnquiryStatus }> = ({ status }) => {
  switch (status) {
    case 'resolved':
    case 'closed':
      return <Badge tone="verified">{status === 'resolved' ? 'Resolved' : 'Closed'}</Badge>;
    case 'awaiting_response':
      return <Badge tone="warning">Awaiting response</Badge>;
    case 'in_discussion':
      return <Badge tone="brand">In discussion</Badge>;
    case 'under_review':
      return <Badge tone="brand">Under review</Badge>;
    default:
      return <Badge tone="neutral">Submitted</Badge>;
  }
};

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
