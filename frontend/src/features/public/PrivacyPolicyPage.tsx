import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { Button, Surface } from '../../components/ui/Primitives';
import { usePageMeta } from '../../hooks/usePageMeta';

export const PrivacyPolicyPage: React.FC = () => {
  usePageMeta({
    title: 'Privacy Policy — Bulwark',
    description:
      'Learn how Bulwark handles customer accounts, authorized security assessment data, enquiries, and cookie preferences.',
    path: '/privacy-policy',
  });

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="space-y-3">
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
          Legal & Privacy
        </span>
        <h1 className="text-[32px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Privacy Policy
        </h1>
        <p className="text-[13px] font-mono text-[var(--color-text-muted)]">Effective date: December 2026</p>
      </div>

      <Surface className="p-6 sm:p-8 space-y-6 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">1. Information We Collect</h2>
          <p>
            When you register for Bulwark, submit a contact enquiry, or request an authorized security assessment, we
            collect only the information required to provide the service:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Account details such as your full name, email address, and optional company name.</li>
            <li>
              Application scope records (application name, target URL, environment, and authorization confirmation) when
              you submit a website for testing.
            </li>
            <li>Messages and consultation details sent through Contact Us or Talk to an Expert.</li>
            <li>
              Optional aggregated performance and page-view analytics—recorded only if you accept analytics cookies.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            2. How We Use & Protect Your Data
          </h2>
          <p>
            Your account, applications, findings, reports, and enquiries are isolated to your authenticated customer
            account and authorized Bulwark reviewers. Passwords are hashed using salted <code className="font-mono">scrypt</code>{' '}
            and session authentication relies on <code className="font-mono">HttpOnly</code> cookies. We never sell or
            rent customer data to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">3. Cookies & Consent</h2>
          <p>
            Bulwark uses strictly necessary session cookies (<code className="font-mono">bulwark_sid</code>) to keep
            authenticated users signed in securely. Optional analytics events are disabled by default until you consent
            via the Cookie Consent banner, and you can update your choice at any time from the footer.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            4. Data Retention & Your Rights
          </h2>
          <p>
            You may request access, correction, or deletion of your account and assessment records by contacting our
            team. Public contact enquiries are retained only as long as needed to respond and maintain support history.
          </p>
        </section>

        <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--color-text-muted)]">
            <Lock className="w-3.5 h-3.5" />
            Questions about privacy?
          </span>
          <div className="flex items-center gap-2.5">
            <Link to="/terms">
              <Button variant="secondary" size="sm">
                View Terms & Conditions
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="sm">
                Contact our team
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </Surface>

      <div className="flex items-center gap-2 text-[12.5px] text-[var(--color-text-muted)]">
        <ShieldCheck className="w-4 h-4 text-[var(--color-brand)]" />
        <span>Bulwark handles customer security findings as confidential assessment records.</span>
      </div>
    </div>
  );
};
