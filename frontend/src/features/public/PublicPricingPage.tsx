import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button, Surface } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { apiRequest } from '../../services/api';
import type { PricingPlanRecord } from '../../types/bulwark';

export const PublicPricingPage: React.FC = () => {
  usePageMeta({
    title: 'Pricing & Packages — Bulwark',
    description:
      'Explore Bulwark security assessment plans for independent developers, startups, and enterprise teams.',
    path: '/pricing',
  });

  const { user } = useAuth();
  const [plans, setPlans] = useState<PricingPlanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ plans: PricingPlanRecord[] }>('/api/public/pricing')
      .then((data) => setPlans(data.plans))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const resolveCtaPath = (plan: PricingPlanRecord) => {
    if (plan.ctaAction === 'contact') {
      return `/contact?category=Pricing+enquiry&plan=${encodeURIComponent(plan.name)}`;
    }
    if (user) {
      return user.role === 'admin' ? '/admin/pricing' : '/portal/submit-website';
    }
    return `/register?plan=${encodeURIComponent(plan.slug)}`;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="max-w-[680px]">
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
          Service packages
        </span>
        <h1 className="mt-2 text-[32px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Transparent plans managed for your security scope
        </h1>
        <p className="mt-2 text-[15px] text-[var(--color-text-secondary)]">
          Choose a starting package for your application assessment, or contact our team for custom scope and
          enterprise requirements.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Surface key={i} className="p-6 h-80 animate-pulse bg-[var(--color-surface-muted)]">
              <div />
            </Surface>
          ))}
        </div>
      ) : error ? (
        <Surface className="p-6 text-[13.5px] text-[var(--color-blocker)]">{error}</Surface>
      ) : plans.length === 0 ? (
        <Surface className="p-8 text-center">
          <p className="text-[15px] font-medium">Pricing packages are currently being updated.</p>
          <Link to="/contact?category=Pricing+enquiry" className="inline-block mt-4">
            <Button>Contact us for pricing</Button>
          </Link>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => (
            <Surface
              key={plan.id}
              className={`p-6 flex flex-col justify-between gap-6 ${
                plan.slug === 'professional' ? 'border-[var(--color-brand)] ring-1 ring-[var(--color-brand)]/20' : ''
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--color-text-primary)]">{plan.name}</h2>
                  <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)] leading-relaxed">
                    {plan.tagline}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--color-border)]">
                  <div className="text-[20px] font-semibold text-[var(--color-text-primary)]">
                    {plan.priceDisplay || 'Contact us for pricing'}
                  </div>
                  {plan.billingNote && (
                    <div className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">{plan.billingNote}</div>
                  )}
                </div>

                <ul className="space-y-2.5 pt-2">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-[13px] text-[var(--color-text-primary)]">
                      <CheckCircle2 className="w-4 h-4 text-[var(--color-verified)] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to={resolveCtaPath(plan)} className="block pt-2">
                <Button
                  variant={plan.ctaAction === 'contact' ? 'secondary' : 'primary'}
                  className="w-full"
                >
                  {plan.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </Surface>
          ))}
        </div>
      )}

      <Surface className="p-6 bg-[var(--color-surface-inset)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
            Need guidance before selecting a package?
          </h3>
          <p className="text-[13px] text-[var(--color-text-secondary)] mt-0.5">
            Speak with our team without submitting a website URL or committing to a plan.
          </p>
        </div>
        <Link to="/contact?category=Pricing+enquiry">
          <Button variant="secondary">Contact sales</Button>
        </Link>
      </Surface>
    </div>
  );
};
