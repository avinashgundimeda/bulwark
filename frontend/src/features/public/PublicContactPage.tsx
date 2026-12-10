import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail, MessageSquare } from 'lucide-react';
import { Button, Input, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { apiRequest } from '../../services/api';

const ENQUIRY_CATEGORIES = [
  'General enquiry',
  'Security assessment',
  'Expert audit',
  'Pricing enquiry',
  'Business partnership',
  'Technical support',
  'Other',
];

export const PublicContactPage: React.FC = () => {
  usePageMeta({
    title: 'Contact Us — Bulwark',
    description:
      'Contact the Bulwark security team about assessments, expert audits, pricing, or technical questions without submitting a website URL.',
    path: '/contact',
  });

  const { user, notify } = useAuth();
  const [searchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'General enquiry';
  const planParam = searchParams.get('plan');

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [company, setCompany] = useState(user?.company ?? '');
  const [category, setCategory] = useState(
    ENQUIRY_CATEGORIES.includes(initialCategory) ? initialCategory : 'General enquiry',
  );
  const [subject, setSubject] = useState(planParam ? `Enquiry about ${planParam}` : '');
  const [message, setMessage] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const [formStartedAt] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ enquiryCode: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          company,
          category,
          subject,
          message,
          website_hp: websiteHp,
          formStartedAt,
        }),
      });
      setSubmittedCode(res.enquiryCode);
      notify({ tone: 'success', title: `Enquiry ${res.enquiryCode} sent`, detail: 'Our team will reply by email.' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 space-y-4">
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
          Contact Bulwark
        </span>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Talk with our security team
        </h1>
        <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
          Ask about assessment scopes, pricing, or pre-launch security reviews. You do not need to submit a website
          URL or application credentials to contact us.
        </p>

        <Surface className="p-4 bg-[var(--color-surface-inset)] space-y-2.5 text-[13px]">
          <div className="flex items-start gap-2.5">
            <MessageSquare className="w-4 h-4 text-[var(--color-brand)] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[var(--color-text-primary)]">Already have an account?</div>
              <p className="text-[var(--color-text-secondary)] mt-0.5">
                Sign in to track your enquiries and view team replies directly in your Customer Portal.
              </p>
              <Link
                to={user ? '/portal/talk-to-expert' : '/login'}
                className="inline-block mt-1.5 font-medium text-[var(--color-brand)] hover:underline"
              >
                {user ? 'Open Talk to an Expert in portal →' : 'Sign in to customer portal →'}
              </Link>
            </div>
          </div>
        </Surface>
      </div>

      <Surface className="lg:col-span-7 p-6">
        {submittedCode ? (
          <div className="py-6 space-y-4">
            <div className="w-10 h-10 rounded-full bg-[var(--color-verified-bg)] border border-[var(--color-verified-border)] flex items-center justify-center text-[var(--color-verified)]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h2 className="text-[19px] font-semibold text-[var(--color-text-primary)]">Enquiry received</h2>
            <p className="text-[13.5px] text-[var(--color-text-secondary)]">
              Your reference ID is <strong className="font-mono text-[var(--color-text-primary)]">{submittedCode}</strong>.
              Our team will review your message and respond to <strong>{email}</strong>.
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  setSubmittedCode(null);
                  setSubject('');
                  setMessage('');
                }}
              >
                Send another message
              </Button>
              <Link to="/">
                <Button>Return to homepage</Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Bot honeypot field */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="contact-website-hp">Leave empty</label>
              <input
                id="contact-website-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHp}
                onChange={(e) => setWebsiteHp(e.target.value)}
              />
            </div>
            {error && (
              <div
                role="alert"
                className="p-3 text-[12.5px] bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border border-[var(--color-blocker-border)] rounded-[var(--radius-md)]"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Full name"
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Email address"
                type="email"
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Company name (optional)"
                placeholder="Acme Software"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
              <Select
                label="Enquiry category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {ENQUIRY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <Input
              label="Subject"
              placeholder="e.g. Question about pre-launch assessment scope"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />

            <Textarea
              label="Message"
              rows={5}
              placeholder="Tell us what you are building and how we can help. No website URL is required."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />

            <div className="pt-2 flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-text-muted)]">
                <Mail className="w-3.5 h-3.5" />
                No website URL required
              </span>
              <Button type="submit" loading={submitting}>
                Send message
              </Button>
            </div>
          </form>
        )}
      </Surface>
    </div>
  );
};
