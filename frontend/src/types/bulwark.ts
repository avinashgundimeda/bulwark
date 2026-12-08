export type UserRole = 'customer' | 'admin';

export type BuilderPlatform = 'Lovable' | 'Bolt' | 'Cursor' | 'Replit' | 'Other';

export type CheckCategory =
  | 'db_rules'
  | 'exposed_secrets'
  | 'access_control'
  | 'auth_sessions'
  | 'headers_rate_deps';

export type Severity = 'blocker' | 'high' | 'medium';

export type FindingStatus = 'open' | 'retest_requested' | 'verified_fixed' | 'accepted_risk';

export type LaunchVerdict = 'blocked' | 'needs_review' | 'ready';

export type AssessmentEnvironment = 'Development' | 'Staging' | 'Production';

export type AssessmentType = 'basic' | 'web_app' | 'api' | 'comprehensive' | 'expert_led';

export type AssessmentStatus =
  | 'submitted'
  | 'pending_approval'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type EnquiryStatus =
  | 'submitted'
  | 'under_review'
  | 'awaiting_response'
  | 'in_discussion'
  | 'resolved'
  | 'closed';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  company: string;
  mfaEnabled: boolean;
  notifyAssessmentUpdates: boolean;
  notifyEnquiryReplies: boolean;
  createdAt: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  name: string;
  websiteUrl: string;
  appType: string;
  builder: string;
  stack: string[];
  environment: AssessmentEnvironment;
  createdAt: string;
  updatedAt: string;
  ownerName?: string;
  ownerEmail?: string;
}

export interface AssessmentRequestRecord {
  id: string;
  userId: string;
  customerName?: string;
  customerEmail?: string;
  applicationId: string;
  appName: string;
  websiteUrl: string;
  appType?: string;
  builder?: string;
  assessmentType: AssessmentType;
  environment: AssessmentEnvironment;
  status: AssessmentStatus;
  authorizationConfirmed: boolean;
  productionApproved: boolean;
  scopeNotes: string;
  assignedTo: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VulnerabilityRecord {
  id: string;
  applicationId: string;
  appName?: string;
  customerName?: string;
  userId: string;
  assessmentRequestId?: string | null;
  category: CheckCategory;
  severity: Severity;
  status: FindingStatus;
  title: string;
  description: string;
  whereFound: string;
  evidenceSnippet: string;
  plainRisk: string;
  fixSteps: string[];
  fixCodeLabel: string;
  fixCodeSnippet: string;
  aiFixPrompt: string;
  retestCheck: string;
  verificationNote: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  applicationId: string;
  appName: string;
  websiteUrl?: string;
  assessmentRequestId?: string | null;
  title: string;
  summary: string;
  verdict: LaunchVerdict;
  openBlockers: number;
  openHigh: number;
  openMedium: number;
  verifiedCount: number;
  publishedBy: string;
  publishedAt: string;
}

export interface EnquiryMessage {
  id: string;
  senderRole: 'visitor' | 'customer' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface CustomerEnquiryRecord {
  id: string;
  enquiryCode: string;
  userId?: string | null;
  name: string;
  email: string;
  company: string;
  category: string;
  subject: string;
  preferredContact: string;
  preferredTime: string;
  hasWebsite: boolean;
  status: EnquiryStatus;
  assignedTo: string;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
  messages: EnquiryMessage[];
}

export interface PricingPlanRecord {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  priceDisplay: string;
  billingNote: string;
  features: string[];
  ctaLabel: string;
  ctaAction: 'register' | 'contact' | 'portal';
  visible: boolean;
  sortOrder: number;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  roleTitle: string;
  bio: string;
  specialty: string;
  isPublic?: boolean;
  isStaffAssignee?: boolean;
  createdAt?: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface CliTokenRecord {
  id: string;
  label: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
}

export interface AuditLogRecord {
  id: string;
  actorUserId?: string;
  actorName?: string;
  actorRole?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  summary: string;
  createdAt: string;
}

/* Legacy compatibility types for existing Admin CLI / CheckMetadata helpers */
export type ScanSource = 'authorized_url' | 'repo_upload' | 'cli_import';

export interface Finding {
  id: string;
  appId: string;
  category: CheckCategory;
  severity: Severity;
  status: 'open' | 'verified_fixed' | 'accepted_risk';
  title: string;
  plainRisk: string;
  whereFound: string;
  evidenceSnippet: string;
  retestCheck: string;
  fixSteps: string[];
  fixCode: { label: string; language: string; snippet: string };
  aiFixPrompt: string;
  verifiedAt?: string;
  verificationNote?: string;
}
