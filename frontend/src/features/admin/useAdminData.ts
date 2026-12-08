import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import type {
  ApplicationRecord,
  AssessmentRequestRecord,
  AuditLogRecord,
  CustomerEnquiryRecord,
  PricingPlanRecord,
  ReportRecord,
  TeamMemberRecord,
  VulnerabilityRecord,
} from '../../types/bulwark';

export interface AdminOverviewData {
  applications: ApplicationRecord[];
  assessments: AssessmentRequestRecord[];
  vulnerabilities: VulnerabilityRecord[];
  reports: ReportRecord[];
  enquiries: CustomerEnquiryRecord[];
  pricingPlans: PricingPlanRecord[];
  teamMembers: TeamMemberRecord[];
  auditLogs: AuditLogRecord[];
}

export function useAdminData() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
