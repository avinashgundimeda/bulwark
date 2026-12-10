import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  clearSessionCookie,
  createSessionRecord,
  hashPassword,
  hashToken,
  parseCookies,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  verifyPassword,
} from './auth.mjs';
import { openDatabase } from './db.mjs';
import {
  checkBotGuard,
  createRateLimiter,
  httpsEnforceMiddleware,
  isValidHttpUrl,
  securityHeadersMiddleware,
  sanitizeEmail,
  sanitizeSingleLine,
  sanitizeText,
} from './security.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 4000);
const ALLOWED_ORIGINS = new Set(
  (process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
);
const db = openDatabase();
const app = express();
app.set('trust proxy', 1);

app.use(httpsEnforceMiddleware);
app.use(securityHeadersMiddleware);

const authRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});
const contactRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 12,
  message: 'Too many contact submissions. Please wait a few minutes before sending another message.',
});
const analyticsRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 90,
});

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});
app.use(express.json({ limit: '1mb' }));

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

function makeEnquiryCode() {
  const num = crypto.randomInt(1000, 9999);
  return `ENQ-${num}`;
}

function logAudit(actor, action, entityType, entityId, summary) {
  db.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, actor_name, actor_role, action, entity_type, entity_id, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    makeId('audlog'),
    actor?.id ?? null,
    actor?.name ?? 'Visitor',
    actor?.role ?? 'visitor',
    action,
    entityType,
    entityId,
    summary,
    new Date().toISOString(),
  );
}

function notifyUser(userId, title, body, link = '') {
  if (!userId) return;
  db.prepare(
    `INSERT INTO notifications (id, user_id, title, body, link, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
  ).run(makeId('ntf'), userId, title, body, link, new Date().toISOString());
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    company: row.company ?? '',
    mfaEnabled: Boolean(row.mfa_enabled),
    notifyAssessmentUpdates: Boolean(row.notify_assessment_updates),
    notifyEnquiryReplies: Boolean(row.notify_enquiry_replies),
    createdAt: row.created_at,
  };
}

function mapVulnerability(row) {
  return {
    id: row.id,
    applicationId: row.application_id,
    userId: row.user_id,
    assessmentRequestId: row.assessment_request_id,
    category: row.category,
    severity: row.severity,
    status: row.status,
    title: row.title,
    description: row.description,
    whereFound: row.where_found,
    evidenceSnippet: row.evidence_snippet,
    plainRisk: row.plain_risk,
    fixSteps: JSON.parse(row.fix_steps_json || '[]'),
    fixCodeLabel: row.fix_code_label || '',
    fixCodeSnippet: row.fix_code_snippet || '',
    aiFixPrompt: row.ai_fix_prompt || '',
    retestCheck: row.retest_check || '',
    verificationNote: row.verification_note || '',
    verifiedAt: row.verified_at || undefined,
    createdAt: row.created_at,
  };
}

function mapApplication(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    websiteUrl: row.website_url,
    appType: row.app_type,
    builder: row.builder,
    stack: JSON.parse(row.stack_json || '[]'),
    environment: row.environment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/* ---------------- Auth Middleware ---------------- */

function attachUser(req, _res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) {
    req.user = null;
    return next();
  }
  const tokenHash = hashToken(rawToken);
  const session = db
    .prepare(
      `SELECT s.token_hash, s.expires_at, u.*
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash);

  if (!session || new Date(session.expires_at).getTime() < Date.now()) {
    if (session) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    req.user = null;
    return next();
  }

  req.sessionTokenHash = tokenHash;
  req.user = sanitizeUser(session);
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  next();
}

app.use(attachUser);

/* ---------------- PUBLIC ENDPOINTS ---------------- */

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/public/pricing', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM pricing_plans WHERE visible = 1 ORDER BY sort_order ASC')
    .all();
  res.json({
    plans: rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      tagline: r.tagline,
      priceDisplay: r.price_display,
      billingNote: r.billing_note,
      features: JSON.parse(r.features_json || '[]'),
      ctaLabel: r.cta_label,
      ctaAction: r.cta_action,
      visible: Boolean(r.visible),
      sortOrder: r.sort_order,
    })),
  });
});

app.get('/api/public/team', (_req, res) => {
  const rows = db
    .prepare('SELECT id, name, role_title, bio, specialty FROM team_members WHERE is_public = 1 ORDER BY created_at ASC')
    .all();
  res.json({
    members: rows.map((r) => ({
      id: r.id,
      name: r.name,
      roleTitle: r.role_title,
      bio: r.bio,
      specialty: r.specialty,
    })),
  });
});

app.post('/api/public/contact', contactRateLimiter, (req, res) => {
  const botCheck = checkBotGuard(req.body);
  if (!botCheck.ok) {
    return res.status(400).json({ error: botCheck.reason });
  }

  const cleanName = sanitizeSingleLine(req.body?.name, 120);
  const cleanEmail = sanitizeEmail(req.body?.email);
  const cleanCompany = sanitizeSingleLine(req.body?.company ?? '', 120);
  const cleanCategory = sanitizeSingleLine(req.body?.category ?? 'General enquiry', 80);
  const cleanSubject = sanitizeSingleLine(req.body?.subject, 160);
  const cleanMessage = sanitizeText(req.body?.message, 4000);

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }
  if (!cleanEmail) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (cleanSubject.length < 3) {
    return res.status(400).json({ error: 'Please provide a subject for your enquiry.' });
  }
  if (cleanMessage.length < 10) {
    return res.status(400).json({ error: 'Please provide details about your request (at least 10 characters).' });
  }

  const now = new Date().toISOString();
  const id = makeId('enq');
  const code = makeEnquiryCode();

  db.prepare(
    `INSERT INTO customer_enquiries (
      id, enquiry_code, user_id, name, email, company, category, subject,
      preferred_contact, preferred_time, has_website, status, assigned_to, internal_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Email', '', 0, 'submitted', '', '', ?, ?)`,
  ).run(
    id,
    code,
    req.user?.id ?? null,
    cleanName,
    cleanEmail,
    cleanCompany,
    cleanCategory,
    cleanSubject,
    now,
    now,
  );

  db.prepare(
    `INSERT INTO enquiry_messages (id, enquiry_id, sender_role, sender_name, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    makeId('msg'),
    id,
    req.user ? 'customer' : 'visitor',
    cleanName,
    cleanMessage,
    now,
  );

  logAudit(req.user, 'public_contact_submitted', 'customer_enquiry', id, `Public contact enquiry ${code} submitted.`);

  res.status(201).json({
    enquiryId: id,
    enquiryCode: code,
    status: 'submitted',
  });
});

app.post('/api/public/analytics', analyticsRateLimiter, (req, res) => {
  const eventType = sanitizeSingleLine(req.body?.eventType, 40);
  const eventPath = sanitizeSingleLine(req.body?.path, 160);
  const label = sanitizeSingleLine(req.body?.label ?? '', 120);
  const viewport = sanitizeSingleLine(req.body?.viewport ?? 'desktop', 20);
  const loadMs = typeof req.body?.loadMs === 'number' && req.body.loadMs >= 0 && req.body.loadMs < 120000 ? Math.round(req.body.loadMs) : null;
  const ttfbMs = typeof req.body?.ttfbMs === 'number' && req.body.ttfbMs >= 0 && req.body.ttfbMs < 60000 ? Math.round(req.body.ttfbMs) : null;

  if (!['page_view', 'cta_click', 'web_vital'].includes(eventType) || !eventPath.startsWith('/')) {
    return res.status(400).json({ error: 'Invalid analytics payload.' });
  }

  db.prepare(
    `INSERT INTO analytics_events (id, event_type, path, label, load_ms, ttfb_ms, viewport, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(makeId('evt'), eventType, eventPath, label, loadMs, ttfbMs, viewport, new Date().toISOString());

  res.status(202).json({ ok: true });
});

/* ---------------- AUTH ENDPOINTS ---------------- */

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/register', authRateLimiter, (req, res) => {
  const botCheck = checkBotGuard(req.body);
  if (!botCheck.ok) {
    return res.status(400).json({ error: botCheck.reason });
  }

  const { password, confirmPassword, acceptedTerms } = req.body ?? {};
  const cleanName = sanitizeSingleLine(req.body?.name, 120);
  const cleanEmail = sanitizeEmail(req.body?.email);
  const cleanCompany = sanitizeSingleLine(req.body?.company ?? '', 120);

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!cleanEmail) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }
  if (acceptedTerms !== true) {
    return res.status(400).json({ error: 'You must accept the Terms and Conditions and Privacy Policy.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const id = makeId('usr');
  const now = new Date().toISOString();
  // Role is strictly 'customer' — self-assignment of admin privileges is impossible.
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, company, mfa_enabled, created_at)
     VALUES (?, ?, ?, ?, 'customer', ?, 0, ?)`,
  ).run(id, cleanName, cleanEmail, hashPassword(password), cleanCompany, now);

  const user = sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
  const { rawToken } = createSessionRecord(db, id);
  setSessionCookie(res, rawToken, req);
  logAudit(user, 'customer_registered', 'user', id, `New customer registered: ${cleanEmail}`);

  res.status(201).json({ user });
});

app.post('/api/auth/login', authRateLimiter, (req, res) => {
  const cleanEmail = sanitizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!cleanEmail || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!row || !verifyPassword(String(password), row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { rawToken } = createSessionRecord(db, row.id);
  setSessionCookie(res, rawToken, req);
  const user = sanitizeUser(row);
  logAudit(user, 'user_login', 'user', row.id, `${user.role} signed in.`);

  res.json({ user });
});

app.post('/api/auth/logout', (req, res) => {
  if (req.sessionTokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
  }
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

app.post('/api/auth/forgot-password', authRateLimiter, (req, res) => {
  const cleanEmail = sanitizeEmail(req.body?.email);
  if (!cleanEmail) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  // Never reveal whether an email exists.
  res.json({
    ok: true,
    message: 'If an account matches that email, password reset instructions have been prepared.',
  });
});

/* ---------------- CUSTOMER PORTAL ENDPOINTS ---------------- */

app.get('/api/portal/overview', requireAuth, (req, res) => {
  const uid = req.user.id;
  const applications = db
    .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY updated_at DESC')
    .all(uid)
    .map(mapApplication);

  const assessments = db
    .prepare(
      `SELECT ar.*, a.name AS app_name, a.website_url AS website_url
       FROM assessment_requests ar
       JOIN applications a ON a.id = ar.application_id
       WHERE ar.user_id = ?
       ORDER BY ar.created_at DESC`,
    )
    .all(uid)
    .map((r) => ({
      id: r.id,
      userId: r.user_id,
      applicationId: r.application_id,
      appName: r.app_name,
      websiteUrl: r.website_url,
      assessmentType: r.assessment_type,
      environment: r.environment,
      status: r.status,
      authorizationConfirmed: Boolean(r.authorization_confirmed),
      productionApproved: Boolean(r.production_approved),
      scopeNotes: r.scope_notes || '',
      assignedTo: r.assigned_to || 'Unassigned',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

  const vulnerabilities = db
    .prepare(
      `SELECT v.*, a.name AS app_name
       FROM vulnerabilities v
       JOIN applications a ON a.id = v.application_id
       WHERE v.user_id = ?
       ORDER BY v.created_at DESC`,
    )
    .all(uid)
    .map((r) => ({ ...mapVulnerability(r), appName: r.app_name }));

  const reports = db
    .prepare(
      `SELECT r.*, a.name AS app_name, a.website_url AS website_url
       FROM reports r
       JOIN applications a ON a.id = r.application_id
       WHERE r.user_id = ?
       ORDER BY r.published_at DESC`,
    )
    .all(uid)
    .map((r) => ({
      id: r.id,
      applicationId: r.application_id,
      appName: r.app_name,
      websiteUrl: r.website_url,
      assessmentRequestId: r.assessment_request_id,
      title: r.title,
      summary: r.summary,
      verdict: r.verdict,
      openBlockers: r.open_blockers,
      openHigh: r.open_high,
      openMedium: r.open_medium,
      verifiedCount: r.verified_count,
      publishedBy: r.published_by,
      publishedAt: r.published_at,
    }));

  const enquiries = db
    .prepare(
      `SELECT id, enquiry_code, name, email, company, category, subject, preferred_contact, preferred_time, has_website, status, assigned_to, created_at, updated_at
       FROM customer_enquiries
       WHERE user_id = ?
       ORDER BY updated_at DESC`,
    )
    .all(uid)
    .map((e) => {
      const msgs = db
        .prepare('SELECT id, enquiry_id, sender_role, sender_name, body, created_at FROM enquiry_messages WHERE enquiry_id = ? ORDER BY created_at ASC')
        .all(e.id);
      return {
        id: e.id,
        enquiryCode: e.enquiry_code,
        name: e.name,
        email: e.email,
        company: e.company || '',
        category: e.category,
        subject: e.subject,
        preferredContact: e.preferred_contact || 'Email',
        preferredTime: e.preferred_time || '',
        hasWebsite: Boolean(e.has_website),
        status: e.status,
        assignedTo: e.assigned_to || 'Bulwark Team',
        createdAt: e.created_at,
        updatedAt: e.updated_at,
        messages: msgs.map((m) => ({
          id: m.id,
          senderRole: m.sender_role,
          senderName: m.sender_name,
          body: m.body,
          createdAt: m.created_at,
        })),
      };
    });

  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20')
    .all(uid)
    .map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      link: n.link,
      isRead: Boolean(n.is_read),
      createdAt: n.created_at,
    }));

  const recentActivity = db
    .prepare('SELECT * FROM audit_logs WHERE actor_user_id = ? ORDER BY created_at DESC LIMIT 12')
    .all(uid)
    .map((l) => ({
      id: l.id,
      summary: l.summary,
      action: l.action,
      createdAt: l.created_at,
    }));

  res.json({
    applications,
    assessments,
    vulnerabilities,
    reports,
    enquiries,
    notifications,
    recentActivity,
  });
});

app.post('/api/portal/assessments', requireAuth, (req, res) => {
  const {
    applicationName,
    websiteUrl,
    appType,
    builder = 'Other',
    stack = [],
    environment,
    assessmentType,
    scopeNotes = '',
    authorizationConfirmed,
  } = req.body ?? {};

  const cleanAppName = sanitizeSingleLine(applicationName, 120);
  const cleanUrl = sanitizeSingleLine(websiteUrl, 512);
  const cleanAppType = sanitizeSingleLine(appType || 'Web Application', 80);
  const cleanBuilder = sanitizeSingleLine(builder || 'Other', 60);
  const cleanScopeNotes = sanitizeText(scopeNotes, 2000);

  if (cleanAppName.length < 2) {
    return res.status(400).json({ error: 'Application name is required.' });
  }
  if (!isValidHttpUrl(cleanUrl)) {
    return res.status(400).json({ error: 'Enter a valid http:// or https:// website URL.' });
  }
  if (!['Development', 'Staging', 'Production'].includes(environment)) {
    return res.status(400).json({ error: 'Select a valid environment (Development, Staging, or Production).' });
  }
  if (!['basic', 'web_app', 'api', 'comprehensive', 'expert_led'].includes(assessmentType)) {
    return res.status(400).json({ error: 'Select a valid assessment type.' });
  }
  if (authorizationConfirmed !== true) {
    return res.status(400).json({
      error: 'You must confirm you own or have written authorization to test this application.',
    });
  }

  const now = new Date().toISOString();
  const uid = req.user.id;

  // Reuse existing customer app if same URL & name exists, else create
  let existingApp = db
    .prepare('SELECT * FROM applications WHERE user_id = ? AND LOWER(website_url) = LOWER(?)')
    .get(uid, cleanUrl);

  let applicationId;
  if (existingApp) {
    applicationId = existingApp.id;
    db.prepare('UPDATE applications SET environment = ?, updated_at = ? WHERE id = ?').run(
      environment,
      now,
      applicationId,
    );
  } else {
    applicationId = makeId('app');
    db.prepare(
      `INSERT INTO applications (id, user_id, name, website_url, app_type, builder, stack_json, environment, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      applicationId,
      uid,
      cleanAppName,
      cleanUrl,
      cleanAppType,
      cleanBuilder,
      JSON.stringify(Array.isArray(stack) ? stack : []),
      environment,
      now,
      now,
    );
  }

  // Production targets always require additional administrative approval before testing begins.
  const initialStatus = environment === 'Production' ? 'pending_approval' : 'submitted';
  const requestId = makeId('asr');

  db.prepare(
    `INSERT INTO assessment_requests (
      id, user_id, application_id, assessment_type, environment, status,
      authorization_confirmed, production_approved, scope_notes, assigned_to, admin_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, '', '', ?, ?)`,
  ).run(
    requestId,
    uid,
    applicationId,
    assessmentType,
    environment,
    initialStatus,
    environment === 'Production' ? 0 : 1,
    cleanScopeNotes,
    now,
    now,
  );

  notifyUser(
    uid,
    `Assessment request submitted for ${String(applicationName).trim()}`,
    environment === 'Production'
      ? 'Production testing requires administrator approval of scope and authorization before starting.'
      : 'Your request has been queued for review by the Bulwark assessment team.',
    '/portal/assessments',
  );

  logAudit(
    req.user,
    'assessment_submitted',
    'assessment_request',
    requestId,
    `Submitted ${assessmentType} assessment request for ${String(applicationName).trim()} (${environment}).`,
  );

  res.status(201).json({
    assessmentRequestId: requestId,
    applicationId,
    status: initialStatus,
  });
});

app.get('/api/portal/applications/:id', requireAuth, (req, res) => {
  const appRow = db
    .prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);

  if (!appRow) {
    return res.status(404).json({ error: 'Application not found.' });
  }

  const assessments = db
    .prepare('SELECT * FROM assessment_requests WHERE application_id = ? AND user_id = ? ORDER BY created_at DESC')
    .all(appRow.id, req.user.id);

  const vulnerabilities = db
    .prepare('SELECT * FROM vulnerabilities WHERE application_id = ? AND user_id = ? ORDER BY created_at DESC')
    .all(appRow.id, req.user.id)
    .map(mapVulnerability);

  const reports = db
    .prepare('SELECT * FROM reports WHERE application_id = ? AND user_id = ? ORDER BY published_at DESC')
    .all(appRow.id, req.user.id);

  const scans = db
    .prepare('SELECT * FROM scans WHERE application_id = ? ORDER BY completed_at DESC')
    .all(appRow.id);

  res.json({
    application: mapApplication(appRow),
    assessments,
    vulnerabilities,
    reports,
    scans,
  });
});

app.post('/api/portal/vulnerabilities/:id/retest', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT * FROM vulnerabilities WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!row) {
    return res.status(404).json({ error: 'Vulnerability not found.' });
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE vulnerabilities
     SET status = 'retest_requested', verification_note = ?
     WHERE id = ? AND user_id = ?`,
  ).run(`Customer requested retest verification on ${now.slice(0, 10)}.`, row.id, req.user.id);

  logAudit(
    req.user,
    'retest_requested',
    'vulnerability',
    row.id,
    `Requested retest verification for "${row.title}".`,
  );

  res.json({ ok: true, status: 'retest_requested' });
});

app.post('/api/portal/vulnerabilities/:id/accept-risk', requireAuth, (req, res) => {
  const { reason } = req.body ?? {};
  if (!reason || String(reason).trim().length < 8) {
    return res.status(400).json({ error: 'Provide a justification note (at least 8 characters).' });
  }
  const row = db
    .prepare('SELECT * FROM vulnerabilities WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!row) {
    return res.status(404).json({ error: 'Vulnerability not found.' });
  }

  const note = `Risk accepted by ${req.user.name}: ${String(reason).trim()}`;
  db.prepare(
    `UPDATE vulnerabilities
     SET status = 'accepted_risk', verification_note = ?, verified_at = ?
     WHERE id = ? AND user_id = ?`,
  ).run(note, new Date().toISOString(), row.id, req.user.id);

  logAudit(req.user, 'risk_accepted', 'vulnerability', row.id, `Accepted risk on "${row.title}".`);
  res.json({ ok: true, status: 'accepted_risk' });
});

app.post('/api/portal/enquiries', requireAuth, (req, res) => {
  const {
    name,
    email,
    company = '',
    category,
    preferredContact = 'Email',
    preferredTime = '',
    message,
  } = req.body ?? {};

  if (!message || String(message).trim().length < 10) {
    return res.status(400).json({ error: 'Please describe what you need help with (at least 10 characters).' });
  }

  const now = new Date().toISOString();
  const id = makeId('enq');
  const code = makeEnquiryCode();
  const cleanCategory = String(category || 'Expert audit').trim();
  const subject = `${cleanCategory} consultation request`;

  db.prepare(
    `INSERT INTO customer_enquiries (
      id, enquiry_code, user_id, name, email, company, category, subject,
      preferred_contact, preferred_time, has_website, status, assigned_to, internal_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'submitted', '', '', ?, ?)`,
  ).run(
    id,
    code,
    req.user.id,
    String(name || req.user.name).trim(),
    String(email || req.user.email).trim().toLowerCase(),
    String(company || req.user.company || '').trim(),
    cleanCategory,
    subject,
    String(preferredContact).trim(),
    String(preferredTime).trim(),
    now,
    now,
  );

  db.prepare(
    `INSERT INTO enquiry_messages (id, enquiry_id, sender_role, sender_name, body, created_at)
     VALUES (?, ?, 'customer', ?, ?, ?)`,
  ).run(makeId('msg'), id, req.user.name, String(message).trim(), now);

  notifyUser(
    req.user.id,
    `Consultation request ${code} received`,
    'Our security team has received your enquiry and will respond in your Enquiries tab.',
    '/portal/enquiries',
  );
  logAudit(req.user, 'consultation_requested', 'customer_enquiry', id, `Submitted consultation ${code} without website details.`);

  res.status(201).json({ id, enquiryCode: code, status: 'submitted' });
});

app.post('/api/portal/enquiries/:id/reply', requireAuth, (req, res) => {
  const { message } = req.body ?? {};
  if (!message || String(message).trim().length < 2) {
    return res.status(400).json({ error: 'Reply message cannot be empty.' });
  }

  const enq = db
    .prepare('SELECT * FROM customer_enquiries WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!enq) {
    return res.status(404).json({ error: 'Enquiry not found.' });
  }

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO enquiry_messages (id, enquiry_id, sender_role, sender_name, body, created_at)
     VALUES (?, ?, 'customer', ?, ?, ?)`,
  ).run(makeId('msg'), enq.id, req.user.name, String(message).trim(), now);

  const nextStatus = enq.status === 'awaiting_response' ? 'in_discussion' : enq.status;
  db.prepare('UPDATE customer_enquiries SET status = ?, updated_at = ? WHERE id = ?').run(nextStatus, now, enq.id);
  logAudit(req.user, 'enquiry_replied', 'customer_enquiry', enq.id, `Customer replied to ${enq.enquiry_code}.`);

  res.status(201).json({ ok: true });
});

app.patch('/api/portal/settings', requireAuth, (req, res) => {
  const { name, company, notifyAssessmentUpdates, notifyEnquiryReplies } = req.body ?? {};
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }

  db.prepare(
    `UPDATE users
     SET name = ?, company = ?, notify_assessment_updates = ?, notify_enquiry_replies = ?
     WHERE id = ?`,
  ).run(
    String(name).trim(),
    String(company ?? '').trim(),
    notifyAssessmentUpdates === false ? 0 : 1,
    notifyEnquiryReplies === false ? 0 : 1,
    req.user.id,
  );

  const updated = sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id));
  res.json({ user: updated });
});

app.post('/api/portal/settings/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!userRow || !verifyPassword(String(currentPassword || ''), userRow.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user.id);
  logAudit(req.user, 'password_updated', 'user', req.user.id, 'Customer updated account password.');
  res.json({ ok: true });
});

app.post('/api/portal/notifications/read-all', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

app.get('/api/portal/cli-tokens', requireAuth, (req, res) => {
  const tokens = db
    .prepare('SELECT id, label, prefix, created_at, last_used_at FROM cli_tokens WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  res.json({ tokens });
});

app.post('/api/portal/cli-tokens', requireAuth, (req, res) => {
  const { label } = req.body ?? {};
  if (!label || String(label).trim().length < 2) {
    return res.status(400).json({ error: 'Token label is required.' });
  }
  const rawToken = `bwk_live_${crypto.randomBytes(16).toString('hex')}`;
  const prefix = rawToken.slice(0, 14);
  const id = makeId('tok');
  db.prepare(
    `INSERT INTO cli_tokens (id, user_id, label, prefix, token_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, req.user.id, String(label).trim(), prefix, hashToken(rawToken), new Date().toISOString().slice(0, 10));
  res.status(201).json({ id, label: String(label).trim(), prefix, rawToken });
});

app.delete('/api/portal/cli-tokens/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM cli_tokens WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

/* ---------------- ADMIN PORTAL ENDPOINTS ---------------- */

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const applications = db
    .prepare(
      `SELECT a.*, u.name AS owner_name, u.email AS owner_email
       FROM applications a
       JOIN users u ON u.id = a.user_id
       ORDER BY a.updated_at DESC`,
    )
    .all()
    .map((r) => ({
      ...mapApplication(r),
      ownerName: r.owner_name,
      ownerEmail: r.owner_email,
    }));

  const assessments = db
    .prepare(
      `SELECT ar.*, a.name AS app_name, a.website_url, a.app_type, a.builder, u.name AS customer_name, u.email AS customer_email
       FROM assessment_requests ar
       JOIN applications a ON a.id = ar.application_id
       JOIN users u ON u.id = ar.user_id
       ORDER BY ar.created_at DESC`,
    )
    .all()
    .map((r) => ({
      id: r.id,
      userId: r.user_id,
      customerName: r.customer_name,
      customerEmail: r.customer_email,
      applicationId: r.application_id,
      appName: r.app_name,
      websiteUrl: r.website_url,
      appType: r.app_type,
      builder: r.builder,
      assessmentType: r.assessment_type,
      environment: r.environment,
      status: r.status,
      authorizationConfirmed: Boolean(r.authorization_confirmed),
      productionApproved: Boolean(r.production_approved),
      scopeNotes: r.scope_notes || '',
      assignedTo: r.assigned_to || '',
      adminNotes: r.admin_notes || '',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

  const vulnerabilities = db
    .prepare(
      `SELECT v.*, a.name AS app_name, u.name AS customer_name
       FROM vulnerabilities v
       JOIN applications a ON a.id = v.application_id
       JOIN users u ON u.id = v.user_id
       ORDER BY v.created_at DESC`,
    )
    .all()
    .map((r) => ({ ...mapVulnerability(r), appName: r.app_name, customerName: r.customer_name }));

  const reports = db
    .prepare(
      `SELECT r.*, a.name AS app_name
       FROM reports r
       JOIN applications a ON a.id = r.application_id
       ORDER BY r.published_at DESC`,
    )
    .all();

  const enquiries = db
    .prepare('SELECT * FROM customer_enquiries ORDER BY updated_at DESC')
    .all()
    .map((e) => {
      const msgs = db
        .prepare('SELECT id, sender_role, sender_name, body, created_at FROM enquiry_messages WHERE enquiry_id = ? ORDER BY created_at ASC')
        .all(e.id);
      return {
        id: e.id,
        enquiryCode: e.enquiry_code,
        userId: e.user_id,
        name: e.name,
        email: e.email,
        company: e.company || '',
        category: e.category,
        subject: e.subject,
        preferredContact: e.preferred_contact || 'Email',
        preferredTime: e.preferred_time || '',
        hasWebsite: Boolean(e.has_website),
        status: e.status,
        assignedTo: e.assigned_to || '',
        internalNotes: e.internal_notes || '',
        createdAt: e.created_at,
        updatedAt: e.updated_at,
        messages: msgs.map((m) => ({
          id: m.id,
          senderRole: m.sender_role,
          senderName: m.sender_name,
          body: m.body,
          createdAt: m.created_at,
        })),
      };
    });

  const pricingPlans = db
    .prepare('SELECT * FROM pricing_plans ORDER BY sort_order ASC')
    .all()
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      tagline: r.tagline,
      priceDisplay: r.price_display,
      billingNote: r.billing_note,
      features: JSON.parse(r.features_json || '[]'),
      ctaLabel: r.cta_label,
      ctaAction: r.cta_action,
      visible: Boolean(r.visible),
      sortOrder: r.sort_order,
    }));

  const teamMembers = db
    .prepare('SELECT * FROM team_members ORDER BY created_at ASC')
    .all()
    .map((m) => ({
      id: m.id,
      name: m.name,
      roleTitle: m.role_title,
      bio: m.bio,
      specialty: m.specialty,
      isPublic: Boolean(m.is_public),
      isStaffAssignee: Boolean(m.is_staff_assignee),
      createdAt: m.created_at,
    }));

  const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 30').all();

  res.json({
    applications,
    assessments,
    vulnerabilities,
    reports,
    enquiries,
    pricingPlans,
    teamMembers,
    auditLogs,
  });
});

app.patch('/api/admin/assessments/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM assessment_requests WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Assessment request not found.' });
  }

  const { status, assignedTo, productionApproved, adminNotes } = req.body ?? {};
  const validStatuses = ['submitted', 'pending_approval', 'scheduled', 'in_progress', 'completed', 'cancelled'];
  const nextStatus = validStatuses.includes(status) ? status : existing.status;
  const nextProdApproved =
    typeof productionApproved === 'boolean' ? (productionApproved ? 1 : 0) : existing.production_approved;
  const nextAssigned = assignedTo !== undefined ? String(assignedTo).trim() : existing.assigned_to;
  const nextNotes = adminNotes !== undefined ? String(adminNotes).trim() : existing.admin_notes;
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE assessment_requests
     SET status = ?, assigned_to = ?, production_approved = ?, admin_notes = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nextStatus, nextAssigned, nextProdApproved, nextNotes, now, existing.id);

  const appRow = db.prepare('SELECT name FROM applications WHERE id = ?').get(existing.application_id);
  notifyUser(
    existing.user_id,
    `Assessment status updated: ${appRow?.name ?? 'Application'}`,
    `Your assessment request is now "${nextStatus.replace('_', ' ')}".`,
    '/portal/assessments',
  );
  logAudit(
    req.user,
    'admin_assessment_updated',
    'assessment_request',
    existing.id,
    `Updated assessment for ${appRow?.name ?? existing.application_id} to ${nextStatus}.`,
  );

  res.json({ ok: true });
});

app.post('/api/admin/assessments/:id/findings', requireAdmin, (req, res) => {
  const ar = db.prepare('SELECT * FROM assessment_requests WHERE id = ?').get(req.params.id);
  if (!ar) {
    return res.status(404).json({ error: 'Assessment request not found.' });
  }
  const {
    category,
    severity,
    title,
    plainRisk,
    whereFound,
    evidenceSnippet,
    fixCodeLabel = 'Recommended remediation',
    fixCodeSnippet = '',
    aiFixPrompt = '',
    retestCheck = '',
  } = req.body ?? {};

  if (!title || !plainRisk || !whereFound) {
    return res.status(400).json({ error: 'Title, plain-English risk, and location are required.' });
  }

  const now = new Date().toISOString();
  const id = makeId('fnd');
  db.prepare(
    `INSERT INTO vulnerabilities (
      id, application_id, user_id, assessment_request_id, category, severity, status,
      title, description, where_found, evidence_snippet, plain_risk, fix_steps_json,
      fix_code_label, fix_code_snippet, ai_fix_prompt, retest_check, verification_note, verified_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', NULL, ?)`,
  ).run(
    id,
    ar.application_id,
    ar.user_id,
    ar.id,
    category || 'headers_rate_deps',
    severity || 'high',
    String(title).trim(),
    String(plainRisk).trim(),
    String(whereFound).trim(),
    String(evidenceSnippet || 'Observed during authorized Bulwark assessment.').trim(),
    String(plainRisk).trim(),
    JSON.stringify(['Apply the recommended fix below.', 'Request a retest in your Bulwark portal.']),
    String(fixCodeLabel).trim(),
    String(fixCodeSnippet).trim(),
    String(aiFixPrompt || `Fix this security finding in ${whereFound}: ${title}`).trim(),
    String(retestCheck || `Verify ${whereFound} remediation`).trim(),
    now,
  );

  const appRow = db.prepare('SELECT name FROM applications WHERE id = ?').get(ar.application_id);
  notifyUser(
    ar.user_id,
    `New security finding added for ${appRow?.name ?? 'your app'}`,
    `${severity?.toUpperCase() || 'HIGH'}: ${String(title).trim()}`,
    '/portal/vulnerabilities',
  );
  logAudit(req.user, 'finding_added', 'vulnerability', id, `Added finding "${title}" to ${appRow?.name ?? ar.application_id}.`);

  res.status(201).json({ id });
});

app.post('/api/admin/assessments/:id/publish-report', requireAdmin, (req, res) => {
  const ar = db.prepare('SELECT * FROM assessment_requests WHERE id = ?').get(req.params.id);
  if (!ar) {
    return res.status(404).json({ error: 'Assessment request not found.' });
  }
  const appRow = db.prepare('SELECT * FROM applications WHERE id = ?').get(ar.application_id);
  const vulns = db.prepare('SELECT * FROM vulnerabilities WHERE application_id = ?').all(ar.application_id);

  const openBlockers = vulns.filter((v) => v.status !== 'verified_fixed' && v.status !== 'accepted_risk' && v.severity === 'blocker').length;
  const openHigh = vulns.filter((v) => v.status !== 'verified_fixed' && v.status !== 'accepted_risk' && v.severity === 'high').length;
  const openMedium = vulns.filter((v) => v.status !== 'verified_fixed' && v.status !== 'accepted_risk' && v.severity === 'medium').length;
  const verifiedCount = vulns.filter((v) => v.status === 'verified_fixed').length;
  const verdict = openBlockers > 0 ? 'blocked' : openHigh > 0 || openMedium > 0 ? 'needs_review' : 'ready';

  const { title, summary } = req.body ?? {};
  const now = new Date().toISOString();
  const reportId = makeId('rep');

  db.prepare(
    `INSERT INTO reports (
      id, application_id, user_id, assessment_request_id, title, summary, verdict,
      open_blockers, open_high, open_medium, verified_count, published_by, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    reportId,
    ar.application_id,
    ar.user_id,
    ar.id,
    String(title || `${appRow?.name ?? 'Application'} — Security Assessment Report`).trim(),
    String(
      summary ||
        `Assessment completed for ${appRow?.name ?? 'application'}. ${openBlockers} launch blocker(s), ${openHigh} high, ${openMedium} medium open; ${verifiedCount} fix(es) verified.`,
    ).trim(),
    verdict,
    openBlockers,
    openHigh,
    openMedium,
    verifiedCount,
    req.user.name,
    now,
  );

  db.prepare(`UPDATE assessment_requests SET status = 'completed', updated_at = ? WHERE id = ?`).run(now, ar.id);
  notifyUser(
    ar.user_id,
    `Security report published for ${appRow?.name ?? 'your app'}`,
    'Your assessment report is ready to review and download in My Reports.',
    '/portal/reports',
  );
  logAudit(req.user, 'report_published', 'report', reportId, `Published report for ${appRow?.name ?? ar.application_id}.`);

  res.status(201).json({ id: reportId, verdict });
});

app.patch('/api/admin/vulnerabilities/:id', requireAdmin, (req, res) => {
  const row = db.prepare('SELECT * FROM vulnerabilities WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Vulnerability not found.' });
  }
  const { status, verificationNote } = req.body ?? {};
  const valid = ['open', 'retest_requested', 'verified_fixed', 'accepted_risk'];
  const nextStatus = valid.includes(status) ? status : row.status;
  const now = new Date().toISOString();
  const verifiedAt = nextStatus === 'verified_fixed' ? now : null;
  const note =
    verificationNote !== undefined
      ? String(verificationNote).trim()
      : nextStatus === 'verified_fixed'
        ? `Verified fixed by ${req.user.name}.`
        : row.verification_note;

  db.prepare(
    `UPDATE vulnerabilities SET status = ?, verification_note = ?, verified_at = ? WHERE id = ?`,
  ).run(nextStatus, note, verifiedAt, row.id);

  if (nextStatus === 'verified_fixed') {
    notifyUser(
      row.user_id,
      `Fix verified: ${row.title}`,
      note,
      '/portal/vulnerabilities',
    );
  }
  logAudit(req.user, 'vulnerability_updated', 'vulnerability', row.id, `Updated "${row.title}" status to ${nextStatus}.`);
  res.json({ ok: true });
});

app.patch('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
  const enq = db.prepare('SELECT * FROM customer_enquiries WHERE id = ?').get(req.params.id);
  if (!enq) {
    return res.status(404).json({ error: 'Enquiry not found.' });
  }
  const { status, category, assignedTo, internalNotes } = req.body ?? {};
  const validStatuses = ['submitted', 'under_review', 'awaiting_response', 'in_discussion', 'resolved', 'closed'];
  const nextStatus = validStatuses.includes(status) ? status : enq.status;
  const nextCat = category !== undefined ? String(category).trim() : enq.category;
  const nextAssigned = assignedTo !== undefined ? String(assignedTo).trim() : enq.assigned_to;
  const nextInternal = internalNotes !== undefined ? String(internalNotes).trim() : enq.internal_notes;
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE customer_enquiries
     SET status = ?, category = ?, assigned_to = ?, internal_notes = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nextStatus, nextCat, nextAssigned, nextInternal, now, enq.id);

  if (enq.user_id && status && status !== enq.status) {
    notifyUser(
      enq.user_id,
      `Enquiry ${enq.enquiry_code} updated`,
      `Status changed to "${nextStatus.replace('_', ' ')}".`,
      '/portal/enquiries',
    );
  }
  logAudit(req.user, 'admin_enquiry_updated', 'customer_enquiry', enq.id, `Updated enquiry ${enq.enquiry_code} (${nextStatus}).`);
  res.json({ ok: true });
});

app.post('/api/admin/enquiries/:id/reply', requireAdmin, (req, res) => {
  const enq = db.prepare('SELECT * FROM customer_enquiries WHERE id = ?').get(req.params.id);
  if (!enq) {
    return res.status(404).json({ error: 'Enquiry not found.' });
  }
  const { message, nextStatus = 'awaiting_response' } = req.body ?? {};
  if (!message || String(message).trim().length < 2) {
    return res.status(400).json({ error: 'Response message is required.' });
  }
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO enquiry_messages (id, enquiry_id, sender_role, sender_name, body, created_at)
     VALUES (?, ?, 'admin', ?, ?, ?)`,
  ).run(makeId('msg'), enq.id, req.user.name, String(message).trim(), now);

  db.prepare('UPDATE customer_enquiries SET status = ?, updated_at = ? WHERE id = ?').run(nextStatus, now, enq.id);

  if (enq.user_id) {
    notifyUser(
      enq.user_id,
      `New response on ${enq.enquiry_code}`,
      String(message).trim().slice(0, 120),
      '/portal/enquiries',
    );
  }
  logAudit(req.user, 'admin_enquiry_replied', 'customer_enquiry', enq.id, `Responded to ${enq.enquiry_code}.`);
  res.status(201).json({ ok: true });
});

app.patch('/api/admin/pricing/:id', requireAdmin, (req, res) => {
  const plan = db.prepare('SELECT * FROM pricing_plans WHERE id = ?').get(req.params.id);
  if (!plan) {
    return res.status(404).json({ error: 'Pricing plan not found.' });
  }
  const { name, tagline, priceDisplay, billingNote, features, ctaLabel, ctaAction, visible } = req.body ?? {};
  db.prepare(
    `UPDATE pricing_plans
     SET name = ?, tagline = ?, price_display = ?, billing_note = ?, features_json = ?, cta_label = ?, cta_action = ?, visible = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    name !== undefined ? String(name).trim() : plan.name,
    tagline !== undefined ? String(tagline).trim() : plan.tagline,
    priceDisplay !== undefined ? String(priceDisplay).trim() : plan.price_display,
    billingNote !== undefined ? String(billingNote).trim() : plan.billing_note,
    Array.isArray(features) ? JSON.stringify(features.map((f) => String(f).trim()).filter(Boolean)) : plan.features_json,
    ctaLabel !== undefined ? String(ctaLabel).trim() : plan.cta_label,
    ['register', 'contact', 'portal'].includes(ctaAction) ? ctaAction : plan.cta_action,
    typeof visible === 'boolean' ? (visible ? 1 : 0) : plan.visible,
    new Date().toISOString(),
    plan.id,
  );

  logAudit(req.user, 'pricing_updated', 'pricing_plan', plan.id, `Updated pricing plan "${name ?? plan.name}".`);
  res.json({ ok: true });
});

app.post('/api/admin/team', requireAdmin, (req, res) => {
  const { name, roleTitle, bio = '', specialty = '', isPublic = false, isStaffAssignee = true } = req.body ?? {};
  if (!name || String(name).trim().length < 2 || !roleTitle || String(roleTitle).trim().length < 2) {
    return res.status(400).json({ error: 'Name and role title are required.' });
  }
  const id = makeId('tm');
  db.prepare(
    `INSERT INTO team_members (id, name, role_title, bio, specialty, is_public, is_staff_assignee, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    String(name).trim(),
    String(roleTitle).trim(),
    String(bio).trim(),
    String(specialty).trim(),
    isPublic ? 1 : 0,
    isStaffAssignee ? 1 : 0,
    new Date().toISOString(),
  );
  logAudit(req.user, 'team_member_added', 'team_member', id, `Added team profile: ${String(name).trim()}.`);
  res.status(201).json({ id });
});

app.patch('/api/admin/team/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM team_members WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Team member not found.' });
  }
  const { name, roleTitle, bio, specialty, isPublic, isStaffAssignee } = req.body ?? {};
  db.prepare(
    `UPDATE team_members SET name = ?, role_title = ?, bio = ?, specialty = ?, is_public = ?, is_staff_assignee = ? WHERE id = ?`,
  ).run(
    name !== undefined ? String(name).trim() : existing.name,
    roleTitle !== undefined ? String(roleTitle).trim() : existing.role_title,
    bio !== undefined ? String(bio).trim() : existing.bio,
    specialty !== undefined ? String(specialty).trim() : existing.specialty,
    typeof isPublic === 'boolean' ? (isPublic ? 1 : 0) : existing.is_public,
    typeof isStaffAssignee === 'boolean' ? (isStaffAssignee ? 1 : 0) : existing.is_staff_assignee,
    existing.id,
  );
  res.json({ ok: true });
});

app.delete('/api/admin/team/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM team_members WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
  const totalPageViews = db.prepare(`SELECT COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'page_view'`).get().cnt;
  const totalCtaClicks = db.prepare(`SELECT COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'cta_click'`).get().cnt;
  const topPages = db
    .prepare(
      `SELECT path, COUNT(*) AS views FROM analytics_events WHERE event_type = 'page_view' GROUP BY path ORDER BY views DESC LIMIT 8`,
    )
    .all();
  const topCtas = db
    .prepare(
      `SELECT label, COUNT(*) AS clicks FROM analytics_events WHERE event_type = 'cta_click' AND label != '' GROUP BY label ORDER BY clicks DESC LIMIT 8`,
    )
    .all();
  const perfStats = db
    .prepare(
      `SELECT ROUND(AVG(load_ms)) AS avg_load_ms, ROUND(AVG(ttfb_ms)) AS avg_ttfb_ms FROM analytics_events WHERE event_type = 'web_vital' AND load_ms IS NOT NULL`,
    )
    .get();
  const viewportBreakdown = db
    .prepare(
      `SELECT viewport, COUNT(*) AS cnt FROM analytics_events WHERE event_type = 'page_view' GROUP BY viewport`,
    )
    .all();

  res.json({
    totalPageViews,
    totalCtaClicks,
    topPages,
    topCtas,
    avgLoadMs: perfStats?.avg_load_ms ?? null,
    avgTtfbMs: perfStats?.avg_ttfb_ms ?? null,
    viewportBreakdown,
  });
});

// Serve production Vite build when running standalone
const distDir = path.resolve(__dirname, '../../frontend/dist');
app.use(
  express.static(distDir, {
    maxAge: '7d',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html') || filePath.endsWith('sitemap.xml') || filePath.endsWith('robots.txt')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  }),
);
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  const indexPath = path.join(distDir, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) next();
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Bulwark API server listening on http://127.0.0.1:${PORT}`);
});
