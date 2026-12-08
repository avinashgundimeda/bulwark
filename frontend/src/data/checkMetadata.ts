import type { CheckCategory, LaunchVerdict, Severity } from '../types/bulwark';

export interface CheckPillarMeta {
  id: CheckCategory;
  shortLabel: string;
  label: string;
  description: string;
  manualChecklist: string[];
  cliCheckFlag: string;
}

export const CHECK_PILLARS: CheckPillarMeta[] = [
  {
    id: 'db_rules',
    shortLabel: 'Database Rules',
    label: 'Database access rules',
    description: 'Supabase Row-Level Security (RLS) policies, Firebase rules, and anonymous table reads/writes.',
    cliCheckFlag: '--check=db-rules',
    manualChecklist: [
      'Confirm RLS is enabled on every public schema table in Supabase',
      'Verify no policy uses USING (true) on tables storing user PII, billing, or private records',
      'Test unauthenticated REST queries with the public anon key return 0 private rows',
    ],
  },
  {
    id: 'exposed_secrets',
    shortLabel: 'Exposed Secrets',
    label: 'Exposed secrets & API keys',
    description: 'Server keys, service-role credentials, and payment/AI secrets in repo history or shipped JS.',
    cliCheckFlag: '--check=secrets',
    manualChecklist: [
      'Search VITE_ / NEXT_PUBLIC_ client env prefixes for service_role, Stripe secret, or OpenAI keys',
      'Inspect production JS bundle for accidentally inlined private tokens',
      'Confirm .env* files are gitignored and rotate any key ever committed',
    ],
  },
  {
    id: 'access_control',
    shortLabel: 'Access Control & IDOR',
    label: 'Broken access control & IDOR',
    description: 'Unauthenticated API endpoints, predictable object IDs without ownership checks, and UI-only admin gates.',
    cliCheckFlag: '--check=access-control',
    manualChecklist: [
      'Verify API routes enforce ownership (WHERE user_id = auth.uid()) rather than trusting request body IDs',
      'Ensure admin routes validate server-side role claims instead of hiding UI buttons',
      'Test fetching another user’s invoice/record ID returns 403 or 404',
    ],
  },
  {
    id: 'auth_sessions',
    shortLabel: 'Auth & Sessions',
    label: 'Auth, JWT & session mistakes',
    description: 'Unverified JWT signatures, open auth redirects, missing email verification gates, and weak cookies.',
    cliCheckFlag: '--check=auth',
    manualChecklist: [
      'Use supabase.auth.getUser() on server routes instead of trusting unverified session cookies or decoded JWTs',
      'Lock OAuth/magic-link redirectTo allowlists to your production domain',
      'Verify password reset and email change require fresh confirmation',
    ],
  },
  {
    id: 'headers_rate_deps',
    shortLabel: 'Headers, Limits & Deps',
    label: 'Rate limits, headers & dependencies',
    description: 'Unthrottled AI/auth endpoints, missing CSP/HSTS/frame protections, and critical package CVEs.',
    cliCheckFlag: '--check=edge-deps',
    manualChecklist: [
      'Add IP/user rate limiting to login, signup, magic-link, and paid AI proxy routes',
      'Set Strict-Transport-Security, X-Frame-Options, X-Content-Type-Options, and Content-Security-Policy',
      'Resolve high/critical npm audit advisories in framework and auth packages',
    ],
  },
];

export const PILLAR_BY_ID: Record<CheckCategory, CheckPillarMeta> = CHECK_PILLARS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CheckCategory, CheckPillarMeta>,
);

export const SEVERITY_LABEL: Record<Severity, string> = {
  blocker: 'Critical / Blocker',
  high: 'High Risk',
  medium: 'Medium',
};

export const ASSESSMENT_TYPE_INFO = {
  basic: {
    label: 'Basic Security Assessment',
    summary: 'Non-intrusive surface check of public configuration, security headers, and exposed bundle secrets.',
  },
  web_app: {
    label: 'Web Application Security Assessment',
    summary: 'Evaluates authentication flows, access controls, database access rules, and common web weaknesses.',
  },
  api: {
    label: 'API Security Assessment',
    summary: 'Inspects API endpoints for authorization gaps, IDOR vulnerabilities, and insecure data exposure.',
  },
  comprehensive: {
    label: 'Comprehensive Assessment',
    summary: 'Combined web application, API, configuration, and launch readiness review across all five Bulwark pillars.',
  },
  expert_led: {
    label: 'Expert-Led Manual Audit',
    summary: 'Human-led manual review of business logic, authorization boundaries, and remediation verification.',
  },
} as const;

export function computeLaunchVerdict(
  findings: Array<{ status: string; severity: Severity }>,
): {
  verdict: LaunchVerdict;
  openBlockers: number;
  openHigh: number;
  openMedium: number;
  verifiedCount: number;
} {
  const open = findings.filter((f) => f.status === 'open' || f.status === 'retest_requested');
  const openBlockers = open.filter((f) => f.severity === 'blocker').length;
  const openHigh = open.filter((f) => f.severity === 'high').length;
  const openMedium = open.filter((f) => f.severity === 'medium').length;
  const verifiedCount = findings.filter((f) => f.status === 'verified_fixed').length;

  let verdict: LaunchVerdict = 'ready';
  if (openBlockers > 0) {
    verdict = 'blocked';
  } else if (openHigh > 0 || openMedium > 0) {
    verdict = 'needs_review';
  }

  return { verdict, openBlockers, openHigh, openMedium, verifiedCount };
}
