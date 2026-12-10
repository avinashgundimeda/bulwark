import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  UserCheck,
} from 'lucide-react';
import { Badge, Button, Surface } from '../../components/ui/Primitives';
import { Reveal } from '../../components/ui/Reveal';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { trackCtaClick } from '../../services/analytics';

const INSPECTION_EXAMPLES = [
  {
    id: 'db',
    pillar: 'Database Rules',
    severity: 'Critical' as const,
    title: 'Table `invoices` accepts anonymous reads via public key',
    target: '/rest/v1/invoices',
    impact: 'Unauthenticated visitors can query customer billing rows directly from browser DevTools.',
    fix: 'Enable Row-Level Security and restrict SELECT/UPDATE to `auth.uid() = user_id`.',
    retestProof: 'Verified: unauthenticated GET /rest/v1/invoices now returns 0 rows.',
  },
  {
    id: 'secrets',
    pillar: 'Exposed Secrets',
    severity: 'Critical' as const,
    title: 'Server secret variable bundled into client JavaScript',
    target: 'dist/assets/index.js',
    impact: 'Private provider keys prefixed with VITE_ or NEXT_PUBLIC_ are visible to every visitor.',
    fix: 'Rotate the key, remove the client prefix, and move privileged calls to a server endpoint.',
    retestProof: 'Verified: production JS bundle contains 0 server-only key signatures.',
  },
  {
    id: 'idor',
    pillar: 'API & Access Control',
    severity: 'High' as const,
    title: 'Record endpoint trusts client ID without verifying owner',
    target: 'GET /api/projects/[id]',
    impact: 'Logged-in users can change the ID in the request to view another account’s records.',
    fix: 'Scope database queries by the verified server session user ID.',
    retestProof: 'Verified: cross-account record lookup returns HTTP 404 Not Found.',
  },
];

const SERVICES = [
  {
    title: 'Website Security Assessment',
    mode: 'Automated + Review',
    group: 'automated' as const,
    icon: Globe,
    checks: ['Client JS bundles', 'Security headers', 'Public config'],
    description:
      'Evaluate websites for common security weaknesses, exposed client configuration, missing security headers, and public misconfigurations.',
  },
  {
    title: 'Web Application Security Testing',
    mode: 'Assessment + Manual Verification',
    group: 'manual' as const,
    icon: ShieldCheck,
    checks: ['Auth workflows', 'Session handling', 'Role boundaries'],
    description:
      'Identify vulnerabilities in application workflows, authentication flows, session handling, and role-based access controls.',
  },
  {
    title: 'Vulnerability Assessment',
    mode: 'Structured Classification',
    group: 'automated' as const,
    icon: FileSearch,
    checks: ['Severity triage', 'Observed evidence', 'Impact clarity'],
    description:
      'Identify, classify, and prioritize security weaknesses based on realistic severity, concrete evidence, and potential business impact.',
  },
  {
    title: 'API Security Testing',
    mode: 'Endpoint & Auth Focus',
    group: 'manual' as const,
    icon: KeyRound,
    checks: ['IDOR checks', 'Ownership guards', 'Rate limiting'],
    description:
      'Assess API endpoints for broken object-level authorization (IDOR), unauthenticated routes, and unintended data exposure.',
  },
  {
    title: 'Security Configuration Review',
    mode: 'Configuration & Rules',
    group: 'automated' as const,
    icon: SlidersHorizontal,
    checks: ['Supabase RLS', 'Firebase rules', 'Env boundaries'],
    description:
      'Review database access policies (such as Supabase RLS or Firebase rules), deployment headers, and environment variable boundaries.',
  },
  {
    title: 'Launch Readiness Assessment',
    mode: 'Pre-Deployment Gate',
    group: 'manual' as const,
    icon: Layers,
    checks: ['Blocker gate', 'Retest sign-off', 'Launch report'],
    description:
      'Help developers and teams understand whether unresolved critical issues remain before opening an application to production users.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit your application',
    artifactLabel: 'Authorization & scope record',
    artifactPreview: 'Target: https://staging.yourapp.com · Environment: Staging · Owner authorization confirmed',
    description:
      'Create an account, enter your website URL and environment, and confirm authorization to test your target.',
  },
  {
    step: '02',
    title: 'Security assessment',
    artifactLabel: 'Authorized checks in scope',
    artifactPreview: 'Running non-intrusive checks: DB access rules · Client bundle secrets · API ownership · Auth',
    description:
      'Bulwark conducts the authorized assessment based on your selected service scope and environment safeguards.',
  },
  {
    step: '03',
    title: 'Review findings',
    artifactLabel: 'Structured report & severity',
    artifactPreview: '2 Critical blockers · 1 High risk · Plain-English impact + captured request evidence',
    description:
      'Receive a structured report with clear severity classification, observed evidence, and plain-language impact.',
  },
  {
    step: '04',
    title: 'Fix vulnerabilities',
    artifactLabel: 'Copy-paste remediation',
    artifactPreview: 'ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY; + tailored AI-editor prompt',
    description:
      'Follow practical, application-specific remediation steps or work with our security specialists when you need hands-on help.',
  },
  {
    step: '05',
    title: 'Retest and verify',
    artifactLabel: 'Launch readiness confirmation',
    artifactPreview: 'Retest passed · 0 open critical blockers · Launch report updated and downloadable',
    description:
      'Request a follow-up retest on resolved findings to verify that your fixes closed the underlying weakness.',
  },
];

const AUDIENCES = [
  {
    title: 'Independent developers',
    detail: 'Verify auth, database rules, and secret boundaries before sharing your product publicly.',
  },
  {
    title: 'Startups & SaaS companies',
    detail: 'Maintain a clear history of assessments, open vulnerabilities, and verified fixes across releases.',
  },
  {
    title: 'Small & medium-sized businesses',
    detail: 'Understand application risks in plain language without needing an internal security department.',
  },
  {
    title: 'Development agencies',
    detail: 'Deliver structured pre-launch security reports alongside client web and API handoffs.',
  },
  {
    title: 'AI-assisted application builders',
    detail: 'Catch common pitfalls in apps built with Lovable, Bolt, Cursor, or Replit before real users sign up.',
  },
  {
    title: 'Teams preparing for production',
    detail: 'Use a repeatable find, fix, and retest workflow before promoting staging builds to production.',
  },
];

const FAQS = [
  {
    q: 'What is Bulwark?',
    a: 'Bulwark is an application security assessment platform that helps developers and businesses find security weaknesses before launch, understand how to fix them, and verify fixes through retesting.',
  },
  {
    q: 'What types of applications can I test?',
    a: 'You can submit web applications, marketing and SaaS websites, REST or serverless APIs, and applications built with modern frameworks or AI-assisted tools such as Lovable, Bolt, Cursor, and Replit.',
  },
  {
    q: 'Do I need technical knowledge?',
    a: 'No. Every finding includes a plain-language explanation of what could go wrong alongside concrete remediation steps you can follow yourself, paste into your editor, or share with a developer.',
  },
  {
    q: 'How does website security testing work?',
    a: 'After you register and confirm you are authorized to test a target, Bulwark scopes the assessment to your selected service and environment. Production targets require explicit approval before testing begins.',
  },
  {
    q: 'How long does an assessment take?',
    a: 'Turnaround depends on your selected assessment type and application scope. You can track real-time request status (Submitted, Pending approval, Scheduled, In progress, Completed) inside your customer portal.',
  },
  {
    q: 'Will I receive a vulnerability report?',
    a: 'Yes. Completed assessments include a structured report inside My Reports summarizing open critical, high, and medium findings, verified fixes, and downloadable documentation.',
  },
  {
    q: 'Can I request another scan after fixing vulnerabilities?',
    a: 'Yes. You can request retesting directly on individual findings or submit a follow-up assessment after deploying fixes so Bulwark can verify remediation.',
  },
  {
    q: 'Can I request manual security testing?',
    a: 'Yes. You can select an Expert-Led Manual Audit when submitting an application, or start a conversation with our team through Talk to an Expert.',
  },
  {
    q: 'Can I contact an expert without submitting my website?',
    a: 'Yes. Both our public Contact page and the Talk to an Expert workflow inside the customer portal let you reach our team without submitting a website URL, repository, or credentials.',
  },
  {
    q: 'Is my application information kept private?',
    a: 'Yes. Applications, assessment requests, vulnerability findings, reports, and enquiries are scoped strictly to your authenticated customer account and authorized Bulwark reviewers.',
  },
  {
    q: 'How do I choose a suitable service?',
    a: 'If you are preparing a pre-launch app, start with a Web Application or Launch Readiness Assessment. If you are unsure, send a consultation request via Talk to an Expert or Contact Us and we will help define the right scope.',
  },
];

export const PublicHomePage: React.FC = () => {
  usePageMeta({
    title: 'Bulwark — Know What’s Vulnerable Before Attackers Find It',
    description:
      'Authorized application security assessments, practical remediation guidance, and verified retesting for websites, SaaS apps, and APIs.',
    path: '/',
  });

  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  // Hero interactive inspector state
  const [selectedExampleIdx, setSelectedExampleIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [retestState, setRetestState] = useState<'idle' | 'checking' | 'verified'>('idle');

  // Services filter state
  const [serviceFilter, setServiceFilter] = useState<'all' | 'automated' | 'manual'>('all');

  // How Bulwark Works pipeline state
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepsPaused, setStepsPaused] = useState(false);

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const primaryHref = user ? (user.role === 'admin' ? '/admin' : '/portal/submit-website') : '/register';
  const selectedExample = INSPECTION_EXAMPLES[selectedExampleIdx];

  // Auto-cycle hero sample inspection tabs gently unless visitor interacts
  useEffect(() => {
    if (heroPaused || retestState !== 'idle') return;
    const timer = setInterval(() => {
      setSelectedExampleIdx((prev) => (prev + 1) % INSPECTION_EXAMPLES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroPaused, retestState]);

  // Auto-advance the 5-step workflow unless visitor interacts
  useEffect(() => {
    if (stepsPaused) return;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [stepsPaused]);

  const handleSimulateRetest = () => {
    setHeroPaused(true);
    setRetestState('checking');
    setTimeout(() => {
      setRetestState('verified');
    }, 750);
  };

  const filteredServices = SERVICES.filter((s) =>
    serviceFilter === 'all' ? true : s.group === serviceFilter,
  );
  const activeWorkflow = WORKFLOW_STEPS[activeStepIdx];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative bg-[var(--color-surface)] border-b border-[var(--color-border)] overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-tech-grid [mask-image:radial-gradient(ellipse_at_top,black_45%,transparent_85%)] pointer-events-none"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-[var(--color-surface)] border border-[var(--color-border-strong)] shadow-xs text-[12px] font-medium text-[var(--color-text-secondary)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[var(--color-brand)]" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-brand)]" />
              </span>
              Authorized application security assessments
            </div>

            <h1 className="text-[34px] sm:text-[42px] font-bold tracking-tight leading-[1.12] text-[var(--color-text-primary)]">
              Know what’s vulnerable before attackers find it.
            </h1>

            <p className="text-[16px] leading-relaxed text-[var(--color-text-secondary)] max-w-[540px]">
              Bulwark helps developers and businesses identify security weaknesses in their applications before launch.
              Get actionable findings, practical remediation guidance, and greater confidence in your deployment.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={primaryHref} onClick={() => trackCtaClick('hero_test_website', '/')}>
                <Button size="lg" className="group">
                  Test your website
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <a href="#services" onClick={() => trackCtaClick('hero_explore_services', '/')}>
                <Button variant="secondary" size="lg">
                  Explore our services
                </Button>
              </a>
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-[var(--color-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                Authorization-verified testing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                Find, fix & retest workflow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[var(--color-brand)]" />
                Talk to an expert anytime
              </span>
            </div>
          </div>

          {/* Interactive Application Inspection Visual */}
          <div
            className="lg:col-span-6 animate-fade-up"
            style={{ animationDelay: '120ms' }}
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
          >
            <div className="relative rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-[var(--shadow-md)] overflow-hidden">
              {/* Live Animated Scan Sweep Line */}
              <div className="relative h-1 w-full bg-[var(--color-dark)] overflow-hidden">
                <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-scan-line" />
              </div>

              <div className="px-4 py-3 bg-[var(--color-dark)] text-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12px] font-mono">
                  <ShieldAlert className="w-4 h-4 text-blue-400" />
                  <span>Sample Pre-Launch Assessment View</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Illustrative example</span>
              </div>

              <div className="p-3.5 bg-[var(--color-surface-inset)] border-b border-[var(--color-border)] flex flex-wrap gap-1.5">
                {INSPECTION_EXAMPLES.map((item, idx) => {
                  const active = selectedExample.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedExampleIdx(idx);
                        setRetestState('idle');
                        setHeroPaused(true);
                      }}
                      className={`px-2.5 py-1 text-[12px] font-medium rounded-[var(--radius-md)] border cursor-pointer transition-all duration-200 ${
                        active
                          ? 'bg-[var(--color-brand)] text-white font-medium border-[var(--color-brand)] shadow-xs'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-surface-muted)]'
                      }`}
                    >
                      {item.pillar}
                    </button>
                  );
                })}
              </div>

              <div key={selectedExample.id} className="p-5 space-y-4 animate-fade-up">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {retestState === 'verified' ? (
                        <Badge tone="verified">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified fixed
                        </Badge>
                      ) : (
                        <Badge tone={selectedExample.severity === 'Critical' ? 'blocker' : 'warning'}>
                          {selectedExample.severity}
                        </Badge>
                      )}
                      <span className="text-[12px] font-mono text-[var(--color-text-muted)]">
                        {selectedExample.target}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
                      {selectedExample.title}
                    </h2>
                  </div>
                </div>

                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Potential impact
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--color-text-primary)]">{selectedExample.impact}</p>
                </div>

                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-verified-bg)] border border-[var(--color-verified-border)]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-verified)]">
                    {retestState === 'verified' ? 'Retest verification result' : 'Practical remediation'}
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--color-text-primary)]">
                    {retestState === 'verified' ? selectedExample.retestProof : selectedExample.fix}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11.5px] font-mono text-[var(--color-text-muted)]">
                    Check {selectedExampleIdx + 1} of {INSPECTION_EXAMPLES.length}
                  </span>
                  {retestState === 'verified' ? (
                    <Button size="sm" variant="secondary" onClick={() => setRetestState('idle')}>
                      Reset preview
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={retestState === 'checking'}
                      onClick={handleSimulateRetest}
                    >
                      <Play className="w-3 h-3 text-[var(--color-brand)]" />
                      {retestState === 'checking' ? 'Verifying fix…' : 'Simulate retest'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT WE DO / SERVICES */}
      <section id="services" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-[660px]">
              <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
                What we do
              </span>
              <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                Focused security assessments built for real deployments
              </h2>
              <p className="mt-2 text-[14.5px] text-[var(--color-text-secondary)]">
                Bulwark distinguishes automated surface checks from expert-led manual reviews so you always know what
                was checked and how findings were verified.
              </p>
            </div>

            <div className="inline-flex p-1 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] shrink-0 self-start">
              {(
                [
                  { id: 'all', label: 'All services' },
                  { id: 'automated', label: 'Automated checks' },
                  { id: 'manual', label: 'Expert & verification' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setServiceFilter(tab.id)}
                  className={`px-3 py-1.5 text-[12px] font-medium rounded-[var(--radius-md)] cursor-pointer transition-all ${
                    serviceFilter === tab.id
                      ? 'bg-[var(--color-dark)] text-white shadow-xs'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((svc, idx) => {
            const Icon = svc.icon;
            return (
              <Reveal key={svc.title} delayMs={idx * 65}>
                <Surface className="group relative h-full p-5 flex flex-col justify-between gap-4 bulwark-card-interactive overflow-hidden">
                  {/* Subtle top accent bar reveal on hover */}
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--color-brand)] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <div className="w-9 h-9 rounded-[var(--radius-md)] bg-[var(--color-brand-subtle)] border border-[var(--color-brand-border)] flex items-center justify-center text-[var(--color-brand)] transition-transform duration-200 group-hover:scale-105">
                        <Icon className="w-4 h-4" />
                      </div>
                      <Badge tone="neutral">{svc.mode}</Badge>
                    </div>
                    <h3 className="text-[15.5px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand)] transition-colors">
                      {svc.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                      {svc.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--color-border)] flex flex-wrap gap-1.5">
                    {svc.checks.map((chk) => (
                      <span
                        key={chk}
                        className="px-2 py-0.5 text-[11px] font-mono bg-[var(--color-surface-inset)] text-[var(--color-text-secondary)] border border-[var(--color-border)] rounded-[var(--radius-sm)]"
                      >
                        {chk}
                      </span>
                    ))}
                  </div>
                </Surface>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* HOW BULWARK WORKS */}
      <section id="how-it-works" className="bg-[var(--color-surface)] border-y border-[var(--color-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 space-y-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-[640px]">
                <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
                  How Bulwark works
                </span>
                <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                  Five transparent steps from submission to verified fix
                </h2>
              </div>
              <span className="text-[12px] font-mono text-[var(--color-text-muted)]">
                Click any step to inspect what happens
              </span>
            </div>
          </Reveal>

          <div
            className="relative"
            onMouseEnter={() => setStepsPaused(true)}
            onMouseLeave={() => setStepsPaused(false)}
          >
            {/* Desktop Horizontal Animated Pipeline Progress Track */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-6 left-[10%] right-[10%] h-[2px] bg-[var(--color-border)] z-0"
            >
              <div
                className="h-full bg-[var(--color-brand)] transition-all duration-500 ease-out"
                style={{ width: `${(activeStepIdx / (WORKFLOW_STEPS.length - 1)) * 100}%` }}
              />
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {WORKFLOW_STEPS.map((item, idx) => {
                const isActive = activeStepIdx === idx;
                const isCompleted = idx < activeStepIdx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      setActiveStepIdx(idx);
                      setStepsPaused(true);
                    }}
                    className={`text-left p-4 rounded-[var(--radius-lg)] border flex flex-col gap-2.5 cursor-pointer transition-all duration-300 ${
                      isActive
                        ? 'bg-[var(--color-surface)] border-[var(--color-brand)] shadow-[var(--shadow-md)] -translate-y-1'
                        : 'bg-[var(--color-surface-inset)] border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center justify-center h-6 px-2 rounded-full text-[11px] font-mono font-semibold transition-colors ${
                          isActive
                            ? 'bg-[var(--color-brand)] text-white'
                            : isCompleted
                              ? 'bg-[var(--color-verified-bg)] text-[var(--color-verified)] border border-[var(--color-verified-border)]'
                              : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]'
                        }`}
                      >
                        Step {item.step}
                      </span>
                      {isActive && (
                        <span className="h-2 w-2 rounded-full bg-[var(--color-brand)] animate-pulse" />
                      )}
                    </div>
                    <h3 className="text-[14.5px] font-semibold text-[var(--color-text-primary)]">{item.title}</h3>
                    <p className="text-[12.5px] leading-relaxed text-[var(--color-text-secondary)]">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Stage Output Strip */}
            <div
              key={activeWorkflow.step}
              className="mt-5 p-4 rounded-[var(--radius-lg)] bg-[var(--color-dark)] text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up"
            >
              <div className="flex items-start sm:items-center gap-3">
                <Terminal className="w-4 h-4 text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-blue-300">
                    Step {activeWorkflow.step} · {activeWorkflow.artifactLabel}
                  </div>
                  <div className="text-[13px] font-mono text-slate-100 mt-0.5">{activeWorkflow.artifactPreview}</div>
                </div>
              </div>
              <Link to={primaryHref} className="shrink-0">
                <Button size="sm">
                  Start Step 01
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHO WE SERVE */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <Reveal>
          <div className="max-w-[620px] mb-10">
            <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
              Who we serve
            </span>
            <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Built for teams shipping applications to real users
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {AUDIENCES.map((aud, idx) => (
            <Reveal key={aud.title} delayMs={idx * 55}>
              <Surface className="h-full p-5 bulwark-card-interactive">
                <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)]">{aud.title}</h3>
                <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)] leading-relaxed">{aud.detail}</p>
              </Surface>
            </Reveal>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE BULWARK */}
      <section className="bg-[var(--color-surface)] border-t border-[var(--color-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <Reveal>
              <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
                Why choose Bulwark
              </span>
              <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                Clarity and remediation instead of noisy alerts
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                No software can promise zero vulnerabilities. Bulwark focuses on helping you find high-impact issues,
                understand them, and verify fixes systematically.
              </p>
            </Reveal>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
            {[
              ['Actionable security findings', 'Concrete evidence and reproduction context instead of vague warnings.'],
              ['Understandable remediation guidance', 'Step-by-step fixes written for developers and business owners.'],
              ['Vulnerability severity classification', 'Prioritized by Critical, High, and Medium risk to launch safety.'],
              ['Retesting and verification', 'Request follow-up verification so closed findings stay confirmed.'],
              ['Centralized assessment history', 'Track every application, report, and fix in one workspace.'],
              ['Optional expert assistance', 'Talk to our team even before you have a website ready to submit.'],
            ].map(([title, desc], idx) => (
              <Reveal key={title} delayMs={idx * 50}>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[var(--color-brand)] shrink-0 mt-1" />
                  <div>
                    <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">{title}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-[var(--color-surface)] border-t border-[var(--color-border)]">
        <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-16">
          <div className="mb-8">
            <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
              FAQ
            </span>
            <h2 className="mt-2 text-[26px] font-semibold tracking-tight">Frequently asked questions</h2>
          </div>

          <div className="divide-y divide-[var(--color-border)] border border-[var(--color-border)] rounded-[var(--radius-xl)] bg-[var(--color-surface)]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[var(--color-surface-inset)] transition-colors"
                  >
                    <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--color-text-muted)] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[13.5px] leading-relaxed text-[var(--color-text-secondary)] animate-fade-up">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="bg-[var(--color-dark)] text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-[580px]">
            <h2 className="text-[24px] font-semibold tracking-tight">Ready to check your application before launch?</h2>
            <p className="mt-2 text-[14px] text-slate-300">
              Create your customer account to submit an authorized assessment request, or contact our team directly—no
              website URL required.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to={primaryHref}>
              <Button size="lg">
                Test your website
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="secondary" size="lg">
                Contact our team
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
