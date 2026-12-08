import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MessageSquare, UserCheck } from 'lucide-react';
import { Button, Input, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';

export const TalkToExpertPage: React.FC = () => {
  const { user, notify } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [company, setCompany] = useState(user?.company ?? '');
  const [category, setCategory] = useState('Expert audit');
  const [preferredContact, setPreferredContact] = useState('Email');
  const [preferredTime, setPreferredTime] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ enquiryCode: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ enquiryCode: string }>('/api/portal/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          company,
          category,
          preferredContact,
          preferredTime,
          message,
        }),
      });
      setCreated({ enquiryCode: res.enquiryCode });
      notify({
        tone: 'success',
        title: `Consultation request ${res.enquiryCode} sent`,
        detail: 'Track responses anytime in My enquiries.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send consultation request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <Surface className="p-7 max-w-[620px] space-y-4">
        <div className="w-10 h-10 rounded-full bg-[var(--color-verified-bg)] border border-[var(--color-verified-border)] flex items-center justify-center text-[var(--color-verified)]">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <h1 className="text-[20px] font-semibold text-[var(--color-text-primary)]">Consultation request received</h1>
        <p className="text-[13.5px] text-[var(--color-text-secondary)]">
          Your enquiry ID is <strong className="font-mono text-[var(--color-text-primary)]">{created.enquiryCode}</strong>.
          You can follow status updates and team replies directly inside My enquiries.
        </p>
        <div className="pt-2 flex flex-wrap gap-2.5">
          <Link to="/portal/enquiries">
            <Button>View My enquiries</Button>
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setCreated(null);
              setMessage('');
            }}
          >
            Send another request
          </Button>
        </div>
      </Surface>
    );
  }

  return (
    <div className="max-w-[760px] space-y-6">
      <div>
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
          Expert consultation · No website required
        </span>
        <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Need help securing your application?
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--color-text-secondary)] leading-relaxed">
          Tell us what you’re working on. Our team can help you understand the right security assessment for your
          requirements. You don’t need to submit your website to get started.
        </p>
      </div>

      <Surface className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 text-[12.5px] bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border border-[var(--color-blocker-border)] rounded-[var(--radius-md)]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Company name (optional)"
              placeholder="Acme Studio"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
            <Select label="Enquiry category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="Expert audit">Expert audit</option>
              <option value="Security assessment">Security assessment</option>
              <option value="Pricing enquiry">Pricing enquiry</option>
              <option value="General enquiry">General enquiry</option>
              <option value="Technical support">Technical support</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Select
              label="Preferred contact method"
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value)}
            >
              <option value="Email">Email</option>
              <option value="Portal messaging">Portal messaging</option>
              <option value="Video call">Video call</option>
            </Select>
            <Input
              label="Preferred meeting time (optional)"
              placeholder="e.g. Weekdays 10am–1pm EST"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
            />
          </div>

          <Textarea
            label="What are you building and how can we help?"
            rows={5}
            placeholder="Share your goals, timeline, or questions. No URL, repository, or credentials are needed."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />

          <div className="pt-2 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-text-muted)]">
              <MessageSquare className="w-3.5 h-3.5" />
              Saved to your enquiry history
            </span>
            <Button type="submit" loading={submitting}>
              <UserCheck className="w-4 h-4" />
              Send consultation request
            </Button>
          </div>
        </form>
      </Surface>
    </div>
  );
};
