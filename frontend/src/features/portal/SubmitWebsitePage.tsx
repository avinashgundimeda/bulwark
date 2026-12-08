import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { ASSESSMENT_TYPE_INFO } from '../../data/checkMetadata';
import { Button, Input, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import type { AssessmentEnvironment, AssessmentType } from '../../types/bulwark';

export const SubmitWebsitePage: React.FC = () => {
  const { notify } = useAuth();

  const [applicationName, setApplicationName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [appType, setAppType] = useState('SaaS Web Application');
  const [builder, setBuilder] = useState('Lovable');
  const [environment, setEnvironment] = useState<AssessmentEnvironment>('Staging');
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('web_app');
  const [scopeNotes, setScopeNotes] = useState('');
  const [authorizationConfirmed, setAuthorizationConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ requestId: string; status: string } | null>(null);

  const selectedInfo = ASSESSMENT_TYPE_INFO[assessmentType];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ assessmentRequestId: string; status: string }>('/api/portal/assessments', {
        method: 'POST',
        body: JSON.stringify({
          applicationName,
          websiteUrl,
          appType,
          builder,
          environment,
          assessmentType,
          scopeNotes,
          authorizationConfirmed,
        }),
      });
      setSubmitted({ requestId: res.assessmentRequestId, status: res.status });
      notify({
        tone: 'success',
        title: 'Assessment request submitted',
        detail: `${applicationName} queued (${res.status.replace('_', ' ')}).`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit assessment request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Surface className="p-7 max-w-[640px] space-y-4">
        <div className="w-10 h-10 rounded-full bg-[var(--color-verified-bg)] border border-[var(--color-verified-border)] flex items-center justify-center text-[var(--color-verified)]">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <h1 className="text-[20px] font-semibold text-[var(--color-text-primary)]">
          Assessment request submitted
        </h1>
        <p className="text-[13.5px] text-[var(--color-text-secondary)] leading-relaxed">
          Your request for <strong>{applicationName}</strong> ({environment}) has been saved under request ID{' '}
          <span className="font-mono">{submitted.requestId}</span> with status{' '}
          <strong>{submitted.status.replace('_', ' ')}</strong>.
          {environment === 'Production' &&
            ' Because you selected Production, an administrator must approve scope and authorization before testing begins.'}
        </p>
        <div className="pt-2 flex flex-wrap gap-2.5">
          <Link to="/portal/assessments">
            <Button>Track in My assessments</Button>
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setSubmitted(null);
              setApplicationName('');
              setWebsiteUrl('');
              setScopeNotes('');
              setAuthorizationConfirmed(false);
            }}
          >
            Submit another application
          </Button>
        </div>
      </Surface>
    );
  }

  return (
    <div className="max-w-[920px] space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Submit a website for security assessment
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Define your application scope and confirm authorization. Bulwark never initiates intrusive testing without
          verified permission.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Surface className="lg:col-span-8 p-6">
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
              <Input
                label="Application name"
                placeholder="e.g. PromptNote"
                value={applicationName}
                onChange={(e) => setApplicationName(e.target.value)}
                required
              />
              <Input
                label="Website URL"
                type="url"
                placeholder="https://staging.yourapp.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <Select label="Application type" value={appType} onChange={(e) => setAppType(e.target.value)}>
                <option value="SaaS Web Application">SaaS Web Application</option>
                <option value="Web Application + API">Web Application + API</option>
                <option value="REST / GraphQL API">REST / GraphQL API</option>
                <option value="Marketing / Content Site">Marketing / Content Site</option>
                <option value="E-commerce Application">E-commerce Application</option>
              </Select>
              <Select label="Built with" value={builder} onChange={(e) => setBuilder(e.target.value)}>
                <option value="Lovable">Lovable</option>
                <option value="Bolt">Bolt</option>
                <option value="Cursor">Cursor</option>
                <option value="Replit">Replit</option>
                <option value="Custom / Other">Custom / Other</option>
              </Select>
              <Select
                label="Environment"
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as AssessmentEnvironment)}
              >
                <option value="Development">Development</option>
                <option value="Staging">Staging</option>
                <option value="Production">Production</option>
              </Select>
            </div>

            {environment === 'Production' && (
              <div className="p-3 rounded-[var(--radius-md)] bg-[var(--color-warning-bg)] border border-[var(--color-warning-border)] text-[12.5px] text-[var(--color-warning)] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Production testing requires additional administrator approval and safe-testing boundaries before any
                  active checks run.
                </span>
              </div>
            )}

            <Select
              label="Type of assessment requested"
              value={assessmentType}
              onChange={(e) => setAssessmentType(e.target.value as AssessmentType)}
            >
              <option value="basic">Basic security assessment</option>
              <option value="web_app">Web application security assessment</option>
              <option value="api">API security assessment</option>
              <option value="comprehensive">Comprehensive assessment</option>
              <option value="expert_led">Expert-led manual assessment</option>
            </Select>

            <Textarea
              label="Scope notes & priority areas (optional)"
              rows={3}
              placeholder="e.g. Check Supabase RLS policies, Stripe checkout endpoints, or authentication flows."
              value={scopeNotes}
              onChange={(e) => setScopeNotes(e.target.value)}
            />

            <label className="flex items-start gap-2.5 p-3.5 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={authorizationConfirmed}
                onChange={(e) => setAuthorizationConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-[12.5px] text-[var(--color-text-secondary)]">
                I confirm that I own this application or hold explicit written authorization from the owner to request
                security testing on this target.
              </span>
            </label>

            <div className="pt-2 flex justify-end">
              <Button type="submit" loading={submitting}>
                <ShieldCheck className="w-4 h-4" />
                Submit for security assessment
              </Button>
            </div>
          </form>
        </Surface>

        <Surface className="lg:col-span-4 p-5 space-y-4 bg-[var(--color-surface-inset)]">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
              Selected scope
            </span>
            <h2 className="mt-1 text-[15px] font-semibold text-[var(--color-text-primary)]">{selectedInfo.label}</h2>
            <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)] leading-relaxed">
              {selectedInfo.summary}
            </p>
          </div>

          <div className="pt-3 border-t border-[var(--color-border)] space-y-2 text-[12.5px] text-[var(--color-text-secondary)]">
            <div className="flex items-center gap-1.5 font-medium text-[var(--color-text-primary)]">
              <Lock className="w-3.5 h-3.5 text-[var(--color-brand)]" />
              Safe testing safeguards
            </div>
            <p>
              Submissions create a scoped assessment request—never an immediate unverified scan. No website yet?{' '}
              <Link to="/portal/talk-to-expert" className="text-[var(--color-brand)] hover:underline">
                Talk to an expert instead.
              </Link>
            </p>
          </div>
        </Surface>
      </div>
    </div>
  );
};
