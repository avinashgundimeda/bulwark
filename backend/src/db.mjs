import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'bulwark.db');

export function openDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedIfEmpty(db);
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
      company TEXT DEFAULT '',
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      notify_assessment_updates INTEGER NOT NULL DEFAULT 1,
      notify_enquiry_replies INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      website_url TEXT NOT NULL,
      app_type TEXT NOT NULL,
      builder TEXT NOT NULL DEFAULT 'Other',
      stack_json TEXT NOT NULL DEFAULT '[]',
      environment TEXT NOT NULL CHECK (environment IN ('Development', 'Staging', 'Production')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessment_requests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      assessment_type TEXT NOT NULL CHECK (assessment_type IN ('basic', 'web_app', 'api', 'comprehensive', 'expert_led')),
      environment TEXT NOT NULL CHECK (environment IN ('Development', 'Staging', 'Production')),
      status TEXT NOT NULL CHECK (status IN ('submitted', 'pending_approval', 'scheduled', 'in_progress', 'completed', 'cancelled')),
      authorization_confirmed INTEGER NOT NULL DEFAULT 0,
      production_approved INTEGER NOT NULL DEFAULT 0,
      scope_notes TEXT DEFAULT '',
      assigned_to TEXT DEFAULT '',
      admin_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      assessment_request_id TEXT REFERENCES assessment_requests(id) ON DELETE SET NULL,
      source TEXT NOT NULL,
      target TEXT NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 24,
      total_findings INTEGER NOT NULL DEFAULT 0,
      blocker_count INTEGER NOT NULL DEFAULT 0,
      triggered_by TEXT NOT NULL,
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vulnerabilities (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assessment_request_id TEXT REFERENCES assessment_requests(id) ON DELETE SET NULL,
      category TEXT NOT NULL CHECK (category IN ('db_rules', 'exposed_secrets', 'access_control', 'auth_sessions', 'headers_rate_deps')),
      severity TEXT NOT NULL CHECK (severity IN ('blocker', 'high', 'medium')),
      status TEXT NOT NULL CHECK (status IN ('open', 'retest_requested', 'verified_fixed', 'accepted_risk')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      where_found TEXT NOT NULL,
      evidence_snippet TEXT NOT NULL,
      plain_risk TEXT NOT NULL,
      fix_steps_json TEXT NOT NULL DEFAULT '[]',
      fix_code_label TEXT NOT NULL DEFAULT '',
      fix_code_snippet TEXT NOT NULL DEFAULT '',
      ai_fix_prompt TEXT NOT NULL DEFAULT '',
      retest_check TEXT NOT NULL DEFAULT '',
      verification_note TEXT DEFAULT '',
      verified_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assessment_request_id TEXT REFERENCES assessment_requests(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      verdict TEXT NOT NULL CHECK (verdict IN ('blocked', 'needs_review', 'ready')),
      open_blockers INTEGER NOT NULL DEFAULT 0,
      open_high INTEGER NOT NULL DEFAULT 0,
      open_medium INTEGER NOT NULL DEFAULT 0,
      verified_count INTEGER NOT NULL DEFAULT 0,
      published_by TEXT NOT NULL,
      published_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_enquiries (
      id TEXT PRIMARY KEY,
      enquiry_code TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT DEFAULT '',
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      preferred_contact TEXT DEFAULT 'Email',
      preferred_time TEXT DEFAULT '',
      has_website INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('submitted', 'under_review', 'awaiting_response', 'in_discussion', 'resolved', 'closed')),
      assigned_to TEXT DEFAULT '',
      internal_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enquiry_messages (
      id TEXT PRIMARY KEY,
      enquiry_id TEXT NOT NULL REFERENCES customer_enquiries(id) ON DELETE CASCADE,
      sender_role TEXT NOT NULL CHECK (sender_role IN ('visitor', 'customer', 'admin')),
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pricing_plans (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      price_display TEXT NOT NULL,
      billing_note TEXT NOT NULL DEFAULT '',
      features_json TEXT NOT NULL DEFAULT '[]',
      cta_label TEXT NOT NULL,
      cta_action TEXT NOT NULL CHECK (cta_action IN ('register', 'contact', 'portal')),
      visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      specialty TEXT NOT NULL DEFAULT '',
      is_public INTEGER NOT NULL DEFAULT 0,
      is_staff_assignee INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cli_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      prefix TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_used_at TEXT
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      path TEXT NOT NULL,
      label TEXT DEFAULT '',
      load_ms INTEGER,
      ttfb_ms INTEGER,
      viewport TEXT DEFAULT 'desktop',
      created_at TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  const now = new Date().toISOString();

  if (userCount === 0) {
    const adminId = 'usr_admin_01';
    const customerId = 'usr_customer_maya';

    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, company, mfa_enabled, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(adminId, 'Bulwark Administrator', 'admin@bulwark.local', hashPassword('AdminBulwark!2026'), 'admin', 'Bulwark', 1, now);

    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, company, mfa_enabled, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      customerId,
      'Maya Chen',
      'maya@invoicepulse.co',
      hashPassword('CustomerBulwark!2026'),
      'customer',
      'InvoicePulse',
      0,
      '2026-12-01T10:00:00Z',
    );

    // Seed internal staff assignee placeholder
    db.prepare(
      `INSERT INTO team_members (id, name, role_title, bio, specialty, is_public, is_staff_assignee, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'tm_staff_01',
      'Bulwark Security Review Team',
      'Application Security Assessment Team',
      '',
      'Web Application & API Security',
      0,
      1,
      now,
    );

    // Seed Maya's Applications
    db.prepare(
      `INSERT INTO applications (id, user_id, name, website_url, app_type, builder, stack_json, environment, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'app_invoicepulse',
      customerId,
      'InvoicePulse',
      'https://invoicepulse-staging.lovable.app',
      'SaaS Web Application',
      'Lovable',
      JSON.stringify(['React', 'Vite', 'Supabase', 'Stripe']),
      'Staging',
      '2026-12-05T10:00:00Z',
      '2026-12-08T16:40:00Z',
    );

    db.prepare(
      `INSERT INTO applications (id, user_id, name, website_url, app_type, builder, stack_json, environment, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'app_deckcraft',
      customerId,
      'DeckCraft AI',
      'https://staging.deckcraft.ai',
      'Web Application + API',
      'Cursor',
      JSON.stringify(['Next.js', 'Prisma', 'PostgreSQL', 'OpenAI']),
      'Staging',
      '2026-12-02T14:00:00Z',
      '2026-12-07T19:20:00Z',
    );

    // Assessment Requests
    db.prepare(
      `INSERT INTO assessment_requests (id, user_id, application_id, assessment_type, environment, status, authorization_confirmed, production_approved, scope_notes, assigned_to, admin_notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'asr_ip_01',
      customerId,
      'app_invoicepulse',
      'web_app',
      'Staging',
      'completed',
      1,
      1,
      'Focus on Supabase RLS rules, Stripe checkout integration, and admin routes before launch.',
      'Bulwark Security Review Team',
      'Initial staging review completed; customer notified of 2 blockers.',
      '2026-12-08T15:00:00Z',
      '2026-12-08T16:40:00Z',
    );

    db.prepare(
      `INSERT INTO assessment_requests (id, user_id, application_id, assessment_type, environment, status, authorization_confirmed, production_approved, scope_notes, assigned_to, admin_notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'asr_dc_01',
      customerId,
      'app_deckcraft',
      'api',
      'Staging',
      'in_progress',
      1,
      1,
      'Verify pitch deck route ownership checks and OpenAI generation rate limits.',
      'Bulwark Security Review Team',
      'IDOR confirmed on /api/decks/[id].',
      '2026-12-07T18:00:00Z',
      '2026-12-07T19:20:00Z',
    );

    // Scans
    db.prepare(
      `INSERT INTO scans (id, application_id, assessment_request_id, source, target, duration_sec, total_findings, blocker_count, triggered_by, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'scn_104',
      'app_invoicepulse',
      'asr_ip_01',
      'authorized_url',
      'https://invoicepulse-staging.lovable.app',
      28,
      4,
      2,
      'Bulwark Administrator',
      '2026-12-08T16:40:00Z',
    );

    // Vulnerabilities for InvoicePulse
    const insertVuln = db.prepare(`
      INSERT INTO vulnerabilities (
        id, application_id, user_id, assessment_request_id, category, severity, status,
        title, description, where_found, evidence_snippet, plain_risk, fix_steps_json,
        fix_code_label, fix_code_snippet, ai_fix_prompt, retest_check, verification_note, verified_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertVuln.run(
      'fnd_ip_01',
      'app_invoicepulse',
      customerId,
      'asr_ip_01',
      'db_rules',
      'blocker',
      'open',
      'Supabase table `invoices` has Row-Level Security disabled',
      'The `invoices` table accepts unauthenticated REST queries with the public anon key.',
      'supabase/migrations/20261201_create_invoices.sql (and /rest/v1/invoices)',
      'GET /rest/v1/invoices?select=* with public anon key -> HTTP 200 OK (42 rows returned).',
      'Anyone opening DevTools on your site can copy your public anon key and read every customer invoice and email address.',
      JSON.stringify([
        'Open the Supabase SQL Editor for your project.',
        'Enable Row-Level Security on `public.invoices` and restrict SELECT/INSERT/UPDATE to `auth.uid() = user_id`.',
        'Request a retest in Bulwark to confirm anonymous queries return 0 rows.',
      ]),
      'SQL — Enable RLS on public.invoices',
      `ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;\n\nCREATE POLICY "Users can view their own invoices"\n  ON public.invoices FOR SELECT\n  USING (auth.uid() = user_id);`,
      'In Supabase, enable Row-Level Security on the `invoices` table and restrict SELECT, INSERT, UPDATE, and DELETE policies to `auth.uid() = user_id`.',
      'Unauthenticated GET /rest/v1/invoices with anon key must return [] or 401/403',
      '',
      null,
      '2026-12-08T16:40:00Z',
    );

    insertVuln.run(
      'fnd_ip_02',
      'app_invoicepulse',
      customerId,
      'asr_ip_01',
      'exposed_secrets',
      'blocker',
      'open',
      'Stripe secret key exposed in shipped client JavaScript bundle',
      'A `VITE_STRIPE_SECRET_KEY` environment variable was compiled into browser JavaScript.',
      'dist/assets/index-4c9a12.js (src/lib/stripe.ts:4)',
      'const stripeKey = import.meta.env.VITE_STRIPE_SECRET_KEY; // literal key in client bundle',
      'Any visitor can extract the secret Stripe key from the browser bundle to read customer records or trigger refunds.',
      JSON.stringify([
        'Revoke the exposed Stripe secret key immediately in the Stripe Dashboard.',
        'Remove `VITE_STRIPE_SECRET_KEY` from `.env` and frontend code.',
        'Move Stripe checkout session creation into a server route or Edge Function.',
      ]),
      'TypeScript — Server-only Stripe initialization',
      `const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' });`,
      'Remove VITE_STRIPE_SECRET_KEY from frontend code and move Stripe calls to a server-only Edge Function.',
      'Scan production bundle assets for sk_live_, sk_test_, and service_role literals',
      '',
      null,
      '2026-12-08T16:40:00Z',
    );

    insertVuln.run(
      'fnd_ip_03',
      'app_invoicepulse',
      customerId,
      'asr_ip_01',
      'access_control',
      'high',
      'open',
      'Admin account listing endpoint lacks server-side role verification',
      'The `get-all-accounts` Edge Function accepts any valid user JWT without verifying admin privileges.',
      'supabase/functions/get-all-accounts/index.ts:18',
      'POST /functions/v1/get-all-accounts with standard user JWT -> HTTP 200 OK',
      'Any signed-in customer can call the admin endpoint directly and read all workspace accounts.',
      JSON.stringify([
        'Verify `user.app_metadata?.role === "admin"` inside the Edge Function.',
        'Return HTTP 403 Forbidden for non-admin callers.',
      ]),
      'TypeScript — Enforce admin role on Edge Function',
      `if (!user || user.app_metadata?.role !== 'admin') {\n  return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });\n}`,
      'Update get-all-accounts to verify user.app_metadata.role === "admin" and return 403 otherwise.',
      'Call /functions/v1/get-all-accounts with non-admin JWT and verify HTTP 403',
      '',
      null,
      '2026-12-08T16:40:00Z',
    );

    insertVuln.run(
      'fnd_ip_05',
      'app_invoicepulse',
      customerId,
      'asr_ip_01',
      'auth_sessions',
      'high',
      'verified_fixed',
      'OAuth redirect allowlist accepted arbitrary external domains',
      'The login callback accepted unvalidated `redirectTo` query parameters.',
      'src/pages/Login.tsx:41',
      'Verified fixed: redirectTo validated against same-origin allowlist.',
      'Attackers could craft login links redirecting users to phishing pages after authentication.',
      JSON.stringify(['Restrict redirect targets to same-origin relative paths.']),
      'TypeScript — Safe relative redirect check',
      `const safeRedirect = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/portal';`,
      'Restrict login redirectTo targets to same-origin relative paths.',
      'Attempt OAuth callback with external redirectTo parameter',
      'Retested against staging callback — external domain rejected.',
      '2026-12-08T16:42:00Z',
      '2026-12-08T16:40:00Z',
    );

    insertVuln.run(
      'fnd_dc_01',
      'app_deckcraft',
      customerId,
      'asr_dc_01',
      'access_control',
      'blocker',
      'open',
      'IDOR on `GET /api/decks/[id]` exposes other users’ pitch decks',
      'The route queries Prisma by `id` without filtering by the authenticated user ID.',
      'src/app/api/decks/[id]/route.ts:14',
      'const deck = await prisma.deck.findUnique({ where: { id: params.id } });',
      'Any logged-in user can change the deck ID in the URL and download another founder’s private pitch deck.',
      JSON.stringify([
        'Read the authenticated `session.user.id` on the server.',
        'Scope Prisma `findFirst` / `update` / `delete` queries with `userId: session.user.id`.',
      ]),
      'src/app/api/decks/[id]/route.ts',
      `const deck = await prisma.deck.findFirst({\n  where: { id: params.id, userId: session.user.id },\n});`,
      'Scope all Prisma deck queries in /api/decks/[id] by userId: session.user.id.',
      'Request another user deck ID with secondary session cookie -> expect 404/403',
      '',
      null,
      '2026-12-07T19:20:00Z',
    );

    // Seed Report for InvoicePulse
    db.prepare(
      `INSERT INTO reports (id, application_id, user_id, assessment_request_id, title, summary, verdict, open_blockers, open_high, open_medium, verified_count, published_by, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'rep_ip_01',
      'app_invoicepulse',
      customerId,
      'asr_ip_01',
      'InvoicePulse — Staging Web Application Assessment Report',
      'Initial assessment identified 2 launch blockers (disabled RLS on invoices and client-exposed Stripe secret key) and 1 high-severity admin endpoint authorization gap. Redirect validation was verified fixed.',
      'blocked',
      2,
      1,
      0,
      1,
      'Bulwark Administrator',
      '2026-12-08T16:45:00Z',
    );

    // Seed Customer Enquiry
    db.prepare(
      `INSERT INTO customer_enquiries (id, enquiry_code, user_id, name, email, company, category, subject, preferred_contact, preferred_time, has_website, status, assigned_to, internal_notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'enq_01',
      'ENQ-4821',
      customerId,
      'Maya Chen',
      'maya@invoicepulse.co',
      'InvoicePulse',
      'Expert audit',
      'Pre-launch review timeline before public launch',
      'Email',
      'Weekday mornings PST',
      1,
      'in_discussion',
      'Bulwark Security Review Team',
      'Customer is targeting a launch later this month and wants manual verification once RLS fixes are deployed.',
      '2026-12-07T20:10:00Z',
      '2026-12-08T09:15:00Z',
    );

    db.prepare(
      `INSERT INTO enquiry_messages (id, enquiry_id, sender_role, sender_name, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      'msg_01',
      'enq_01',
      'customer',
      'Maya Chen',
      'We are preparing to launch InvoicePulse publicly. Once we apply the Supabase RLS policies and move Stripe keys to Edge Functions, how do we schedule a retest?',
      '2026-12-07T20:10:00Z',
    );

    db.prepare(
      `INSERT INTO enquiry_messages (id, enquiry_id, sender_role, sender_name, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      'msg_02',
      'enq_01',
      'admin',
      'Bulwark Administrator',
      'You can request a retest directly on each resolved vulnerability inside your portal, or submit a follow-up assessment request once your staging fixes are deployed.',
      '2026-12-08T09:15:00Z',
    );

    db.prepare(
      `INSERT INTO notifications (id, user_id, title, body, link, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'ntf_01',
      customerId,
      'Assessment report published for InvoicePulse',
      '2 launch blockers require fixes before production deployment.',
      '/portal/reports',
      0,
      '2026-12-08T16:45:00Z',
    );
  }

  const planCount = db.prepare('SELECT COUNT(*) AS cnt FROM pricing_plans').get().cnt;
  if (planCount === 0) {
    const insertPlan = db.prepare(`
      INSERT INTO pricing_plans (id, slug, name, tagline, price_display, billing_note, features_json, cta_label, cta_action, visible, sort_order, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPlan.run(
      'plan_starter',
      'starter',
      'Free / Starter',
      'For developers who want to understand their application’s security posture.',
      'Contact us for pricing',
      'Configurable by Bulwark administrators',
      JSON.stringify([
        'Basic application registration',
        'Limited security assessment',
        'Basic vulnerability overview',
        'Access to customer dashboard',
      ]),
      'Get started',
      'register',
      1,
      1,
      now,
    );

    insertPlan.run(
      'plan_professional',
      'professional',
      'Professional',
      'For developers and growing businesses preparing for production launch.',
      'Contact us for pricing',
      'Configurable by Bulwark administrators',
      JSON.stringify([
        'Expanded assessment capacity',
        'Detailed vulnerability reports',
        'Practical remediation guidance',
        'Centralized scan history',
        'Retesting and fix verification',
      ]),
      'Choose plan',
      'register',
      1,
      2,
      now,
    );

    insertPlan.run(
      'plan_enterprise',
      'enterprise',
      'Business / Enterprise',
      'For organizations requiring deeper security assistance and custom scope.',
      'Contact us for pricing',
      'Custom scope',
      JSON.stringify([
        'Advanced assessment options',
        'Multiple applications',
        'Expert-led security assistance',
        'Detailed assessment reporting',
        'Priority support & custom engagement options',
      ]),
      'Contact sales',
      'contact',
      1,
      3,
      now,
    );
  }

  const publicTeamCount = db.prepare('SELECT COUNT(*) AS cnt FROM team_members WHERE is_public = 1').get().cnt;
  const avinashExists = db.prepare('SELECT id FROM team_members WHERE id = ?').get('tm_avinash_01');
  if (publicTeamCount === 0 && !avinashExists) {
    db.prepare(
      `INSERT INTO team_members (id, name, role_title, bio, specialty, is_public, is_staff_assignee, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'tm_avinash_01',
      'Avinash Gundimeda',
      'Cybersecurity | Linux System Administrator | Full Stack Developer (MERN) | Content Creator',
      'Mohan Babu University · Addanki, Andhra Pradesh, India',
      'Cybersecurity',
      1,
      1,
      now,
    );
  }
}
