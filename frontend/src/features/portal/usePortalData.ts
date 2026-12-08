import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import type {
  ApplicationRecord,
  AssessmentRequestRecord,
  AuditLogRecord,
  CustomerEnquiryRecord,
  NotificationRecord,
  ReportRecord,
  VulnerabilityRecord,
} from '../../types/bulwark';

export interface PortalOverviewData {
  applications: ApplicationRecord[];
  assessments: AssessmentRequestRecord[];
  vulnerabilities: VulnerabilityRecord[];
  reports: ReportRecord[];
  enquiries: CustomerEnquiryRecord[];
  notifications: NotificationRecord[];
  recentActivity: AuditLogRecord[];
}

export function usePortalData() {
  const [data, setData] = useState<PortalOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await apiRequest<PortalOverviewData>('/api/portal/overview');
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portal data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
