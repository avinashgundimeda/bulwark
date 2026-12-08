import React, { useState } from 'react';
import { Button, Input, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { useAdminData } from './useAdminData';
import type { PricingPlanRecord } from '../../types/bulwark';

const PlanEditorCard: React.FC<{
  plan: PricingPlanRecord;
  onSaved: () => Promise<void>;
}> = ({ plan, onSaved }) => {
  const { notify } = useAuth();
  const [name, setName] = useState(plan.name);
  const [tagline, setTagline] = useState(plan.tagline);
  const [priceDisplay, setPriceDisplay] = useState(plan.priceDisplay);
  const [billingNote, setBillingNote] = useState(plan.billingNote);
  const [featuresText, setFeaturesText] = useState(plan.features.join('\n'));
  const [ctaLabel, setCtaLabel] = useState(plan.ctaLabel);
  const [ctaAction, setCtaAction] = useState(plan.ctaAction);
  const [visible, setVisible] = useState(plan.visible);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/api/admin/pricing/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          tagline,
          priceDisplay,
          billingNote,
          features: featuresText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          ctaLabel,
          ctaAction,
          visible,
        }),
      });
      notify({ tone: 'success', title: `Saved ${name} plan`, detail: 'Public /pricing page updated.' });
      await onSaved();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to save plan.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Surface className="p-5">
      <form onSubmit={handleSave} className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
          <span className="font-mono text-[12px] text-[var(--color-text-muted)]">Slug: {plan.slug}</span>
          <label className="flex items-center gap-2 text-[12.5px] cursor-pointer">
            <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
            <span>Visible on public pricing</span>
          </label>
        </div>

        <Input label="Plan name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} required />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Displayed price"
            placeholder="Contact us for pricing"
            value={priceDisplay}
            onChange={(e) => setPriceDisplay(e.target.value)}
            required
          />
          <Input label="Billing note" value={billingNote} onChange={(e) => setBillingNote(e.target.value)} />
        </div>
        <Textarea
          label="Features (one per line)"
          rows={4}
          value={featuresText}
          onChange={(e) => setFeaturesText(e.target.value)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="CTA button text" value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} required />
          <Select
            label="CTA destination"
            value={ctaAction}
            onChange={(e) => setCtaAction(e.target.value as 'register' | 'contact' | 'portal')}
          >
            <option value="register">Customer registration</option>
            <option value="contact">Contact sales</option>
            <option value="portal">Customer portal</option>
          </Select>
        </div>

        <Button type="submit" size="sm" loading={saving}>
          Save plan changes
        </Button>
      </form>
    </Surface>
  );
};

export const AdminPricingPage: React.FC = () => {
  const { data, loading, error, reload } = useAdminData();

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading pricing plans…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Pricing management</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Configure package names, displayed pricing text, feature lists, visibility, and CTAs shown on the public
          Pricing page.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {data.pricingPlans.map((plan) => (
          <PlanEditorCard key={plan.id} plan={plan} onSaved={reload} />
        ))}
      </div>
    </div>
  );
};
