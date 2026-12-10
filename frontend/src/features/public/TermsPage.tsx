import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { Button, Surface } from '../../components/ui/Primitives';
import { usePageMeta } from '../../hooks/usePageMeta';

export const TermsPage: React.FC = () => {
  usePageMeta({
    title: 'Terms and Conditions — Bulwark',
    description:
      'Review Bulwark terms of service, authorized security testing rules, acceptable use, and assessment scope.',
    path: '/terms',
  });

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="space-y-3">
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
          Legal & Compliance
        </span>
        <h1 className="text-[32px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Terms and Conditions
        </h1>
        <p className="text-[13px] font-mono text-[var(--color-text-muted)]">Effective date: December 2026</p>
      </div>

      <Surface className="p-6 sm:p-8 space-y-6 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            1. Authorized Security Testing Only
          </h2>
          <p>
            By submitting any website URL, API, or application to Bulwark, you represent and warrant that you are the
            rightful owner of the target system or hold explicit written authorization from the owner permitting
            security assessments. Submitting unauthorized third-party systems is strictly prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            2. Scope & Production Safeguards
          </h2>
          <p>
            Assessments submitted for Production environments require explicit administrative review and scope approval
            before active testing begins. Bulwark performs scoped, non-destructive verification checks designed to
            minimize operational impact.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">
            3. Account Security & Acceptable Use
          </h2>
          <p>
            You are responsible for safeguarding your account credentials and personal CLI tokens. You may not attempt
            to bypass platform access controls, abuse rate limits, submit automated spam, or access records belonging to
            other customers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-[17px] font-semibold text-[var(--color-text-primary)]">4. Assessment Limitations</h2>
          <p>
            Security assessments and retests identify weaknesses observable within the agreed scope at the time of
            testing. They help reduce deployment risk, but no assessment guarantees absolute security or the absence of
            all future vulnerabilities.
          </p>
        </section>

        <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--color-text-muted)]">
            <ShieldAlert className="w-3.5 h-3.5" />
            Need clarification on testing scope?
          </span>
          <div className="flex items-center gap-2.5">
            <Link to="/privacy-policy">
              <Button variant="secondary" size="sm">
                Read Privacy Policy
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="sm">
                Contact us
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </Surface>
    </div>
  );
};
