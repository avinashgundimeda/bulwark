import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { BulwarkMark } from '../../components/shared/BulwarkMark';
import { Button, Input, Modal } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';

const AuthLayout: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col lg:flex-row">
    {/* Left Value Panel */}
    <div className="lg:w-[440px] xl:w-[480px] bg-[#0F172A] text-slate-100 p-8 lg:p-11 flex flex-col justify-between shrink-0">
      <div>
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5">
            <BulwarkMark size={26} />
            <span className="text-[16px] font-semibold tracking-tight text-white">Bulwark</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-1 text-[12px] text-slate-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" />
            Public site
          </Link>
        </div>

        <h1 className="mt-10 text-[24px] leading-[1.25] font-semibold tracking-tight text-white">
          Know what’s vulnerable before attackers find it.
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-slate-300">
          Submit an authorized application for assessment, track findings and remediation guidance, or consult directly
          with our security team—even before your website is live.
        </p>

        <div className="mt-8 space-y-3 border-t border-slate-800 pt-6">
          {[
            'Submit websites or APIs with explicit authorization',
            'Track assessment progress, findings, and reports',
            'Request follow-up retests after fixing vulnerabilities',
            'Talk to an expert without submitting website details',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 text-[13px] text-slate-200">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 pt-5 border-t border-slate-800 flex items-center justify-between text-[12px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          Customer data strictly isolated
        </span>
        <span className="font-mono">Bulwark Portal</span>
      </div>
    </div>

    {/* Right Form Canvas */}
    <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-6">
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--color-text-primary)]">{title}</h2>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{subtitle}</p>
        </div>
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-xl)] p-6 shadow-[var(--shadow-sm)]">
          {children}
        </div>
      </div>
    </div>
  </div>
);

export const LoginPage: React.FC = () => {
  const { login, notify } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPassword);
      notify({ tone: 'success', title: `Signed in as ${user.name}` });
      navigate(user.role === 'admin' ? '/admin' : '/portal', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  return (
    <AuthLayout
      title="Sign in to Bulwark"
      subtitle="Access your customer security portal or authorized administrator workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 text-[12.5px] bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border border-[var(--color-blocker-border)] rounded-[var(--radius-md)]"
          >
            {error}
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          required
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13px] font-medium text-[var(--color-text-primary)]">
              Password
            </label>
            <Link to="/forgot-password" className="text-[12px] text-[var(--color-brand)] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              required
              className="h-9 w-full pl-3 pr-10 text-[13px] bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-[var(--radius-md)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          Sign in
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </form>

      {/* Seeded Dev/Eval Account Quick Fill */}
      <details className="mt-5 pt-4 border-t border-[var(--color-border)] text-[12px] text-[var(--color-text-secondary)]">
        <summary className="cursor-pointer font-medium text-[var(--color-text-primary)]">
          Seeded evaluation accounts
        </summary>
        <div className="mt-2.5 space-y-2">
          <div className="p-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] flex items-center justify-between gap-2">
            <div>
              <div className="font-medium text-[var(--color-text-primary)]">Customer (Maya Chen)</div>
              <div className="font-mono text-[11px] text-[var(--color-text-muted)]">maya@invoicepulse.co</div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              type="button"
              onClick={() => void performLogin('maya@invoicepulse.co', 'CustomerBulwark!2026')}
            >
              Sign in
            </Button>
          </div>
          <div className="p-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] border border-[var(--color-border)] flex items-center justify-between gap-2">
            <div>
              <div className="font-medium text-[var(--color-text-primary)]">Administrator</div>
              <div className="font-mono text-[11px] text-[var(--color-text-muted)]">admin@bulwark.local</div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              type="button"
              onClick={() => void performLogin('admin@bulwark.local', 'AdminBulwark!2026')}
            >
              Sign in
            </Button>
          </div>
        </div>
      </details>

      <p className="mt-5 pt-4 border-t border-[var(--color-border)] text-[12.5px] text-center text-[var(--color-text-secondary)]">
        New to Bulwark?{' '}
        <Link to="/register" className="font-medium text-[var(--color-brand)] hover:underline">
          Create customer account
        </Link>
      </p>
    </AuthLayout>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, notify } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planHint = searchParams.get('plan');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, company, password, confirmPassword, acceptedTerms });
      notify({
        tone: 'success',
        title: 'Account created',
        detail: 'Welcome to your Bulwark customer portal.',
      });
      navigate('/portal', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your Bulwark account"
      subtitle={
        planHint
          ? `Register to get started with the ${planHint} workflow inside your customer portal.`
          : 'Submit websites for authorized assessment or consult directly with our security team.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div
            role="alert"
            className="p-3 text-[12.5px] bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border border-[var(--color-blocker-border)] rounded-[var(--radius-md)]"
          >
            {error}
          </div>
        )}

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
          placeholder="alex@yourapp.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          label="Company or project name (optional)"
          placeholder="Acme Labs"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-password" className="text-[13px] font-medium text-[var(--color-text-primary)]">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="h-9 w-full pl-3 pr-10 text-[13px] bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-[var(--radius-md)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11.5px] text-[var(--color-text-muted)]">Minimum 8 characters.</p>
        </div>

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <label className="flex items-start gap-2.5 pt-1 text-[12.5px] text-[var(--color-text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            I accept Bulwark’s{' '}
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="text-[var(--color-brand)] hover:underline cursor-pointer"
            >
              Terms of Service & Privacy Policy
            </button>{' '}
            and confirm I will only submit applications I am authorized to test.
          </span>
        </label>

        <Button type="submit" className="w-full" loading={submitting}>
          Create customer account
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </form>

      <p className="mt-5 pt-4 border-t border-[var(--color-border)] text-[12.5px] text-center text-[var(--color-text-secondary)]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[var(--color-brand)] hover:underline">
          Sign in
        </Link>
      </p>

      <Modal
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        title="Terms of Service & Privacy Policy"
        description="Summary of Bulwark customer authorization and data handling."
      >
        <div className="space-y-3 text-[13px] text-[var(--color-text-secondary)] leading-relaxed">
          <p>
            <strong>Authorized Testing Only:</strong> You may only submit domains, applications, or APIs that you own
            or have explicit written permission from the owner to evaluate.
          </p>
          <p>
            <strong>Privacy & Data Isolation:</strong> Application records, vulnerability findings, reports, and
            enquiries are isolated to your customer account and reviewed only by authorized Bulwark staff.
          </p>
          <div className="pt-2 flex justify-end">
            <Button size="sm" onClick={() => setTermsOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </AuthLayout>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSentMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email to receive password recovery instructions."
    >
      {sentMessage ? (
        <div className="space-y-4">
          <div className="p-3.5 bg-[var(--color-verified-bg)] border border-[var(--color-verified-border)] rounded-[var(--radius-md)] text-[13px] text-[var(--color-verified)]">
            {sentMessage}
          </div>
          <Link to="/login" className="block text-center text-[12.5px] text-[var(--color-brand)] hover:underline">
            Return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-[12.5px] bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border border-[var(--color-blocker-border)] rounded-[var(--radius-md)]">
              {error}
            </div>
          )}
          <Input
            label="Account email"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" loading={loading}>
            Send recovery instructions
          </Button>
          <div className="text-center">
            <Link to="/login" className="text-[12.5px] text-[var(--color-text-secondary)] hover:underline">
              Back to sign in
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <AuthLayout title="Password recovery" subtitle="Sign in after completing your email recovery link.">
      <div className="space-y-4 text-[13px] text-[var(--color-text-secondary)]">
        <p>Use your updated password to sign in to your Bulwark portal.</p>
        <Button className="w-full" onClick={() => navigate('/login')}>
          Go to sign in
        </Button>
      </div>
    </AuthLayout>
  );
};
