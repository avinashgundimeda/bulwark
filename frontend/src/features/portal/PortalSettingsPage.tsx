import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus } from 'lucide-react';
import { Button, CodeBlock, Input, Surface } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import type { CliTokenRecord } from '../../types/bulwark';

export const PortalSettingsPage: React.FC = () => {
  const { user, refreshMe, notify } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [company, setCompany] = useState(user?.company ?? '');
  const [notifyAssessments, setNotifyAssessments] = useState(user?.notifyAssessmentUpdates ?? true);
  const [notifyEnquiries, setNotifyEnquiries] = useState(user?.notifyEnquiryReplies ?? true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [tokens, setTokens] = useState<CliTokenRecord[]>([]);
  const [tokenLabel, setTokenLabel] = useState('');
  const [revealedToken, setRevealedToken] = useState<string | null>(null);

  const loadTokens = async () => {
    try {
      const res = await apiRequest<{ tokens: CliTokenRecord[] }>('/api/portal/cli-tokens');
      setTokens(res.tokens);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadTokens();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/api/portal/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          company,
          notifyAssessmentUpdates: notifyAssessments,
          notifyEnquiryReplies: notifyEnquiries,
        }),
      });
      await refreshMe();
      notify({ tone: 'success', title: 'Account settings saved' });
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Could not save settings.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setSavingPw(true);
    try {
      await apiRequest('/api/portal/settings/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      notify({ tone: 'success', title: 'Password updated' });
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenLabel.trim()) return;
    try {
      const res = await apiRequest<{ rawToken: string }>('/api/portal/cli-tokens', {
        method: 'POST',
        body: JSON.stringify({ label: tokenLabel }),
      });
      setRevealedToken(res.rawToken);
      setTokenLabel('');
      await loadTokens();
      notify({ tone: 'success', title: 'CLI token created' });
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to create token.' });
    }
  };

  const handleRevokeToken = async (id: string) => {
    await apiRequest(`/api/portal/cli-tokens/${id}`, { method: 'DELETE' });
    await loadTokens();
    notify({ tone: 'info', title: 'CLI token revoked' });
  };

  return (
    <div className="space-y-6 max-w-[820px]">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Account & security settings</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Manage your profile, notifications, password, plan details, and CLI integration tokens.
        </p>
      </div>

      {/* Profile & Notifications */}
      <Surface className="p-6">
        <h2 className="text-[15px] font-semibold mb-4">Profile & notification preferences</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
          <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email address" value={user?.email ?? ''} disabled hint="Account email cannot be changed." />
          <Input label="Company / organization" value={company} onChange={(e) => setCompany(e.target.value)} />

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2.5 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={notifyAssessments}
                onChange={(e) => setNotifyAssessments(e.target.checked)}
              />
              <span>Notify me when assessment status or reports update</span>
            </label>
            <label className="flex items-center gap-2.5 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEnquiries}
                onChange={(e) => setNotifyEnquiries(e.target.checked)}
              />
              <span>Notify me when Bulwark responds to an enquiry</span>
            </label>
          </div>

          <Button type="submit" loading={savingProfile}>
            Save changes
          </Button>
        </form>
      </Surface>

      {/* Password */}
      <Surface className="p-6">
        <h2 className="text-[15px] font-semibold mb-4">Change password</h2>
        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          {pwError && (
            <div className="p-3 text-[12.5px] bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border border-[var(--color-blocker-border)] rounded-[var(--radius-md)]">
              {pwError}
            </div>
          )}
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New password"
            type="password"
            hint="Minimum 8 characters."
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Button type="submit" variant="secondary" loading={savingPw}>
            Update password
          </Button>
        </form>
      </Surface>

      {/* Subscription & Billing Status (Honest without fake checkout widgets) */}
      <Surface className="p-6 space-y-2">
        <h2 className="text-[15px] font-semibold">Plan & billing information</h2>
        <p className="text-[13px] text-[var(--color-text-secondary)]">
          Self-serve card checkout is not enabled in this portal. Plan upgrades, custom assessment scopes, and
          invoicing are coordinated directly with our team.
        </p>
        <div className="pt-2 flex flex-wrap gap-2.5">
          <Link to="/pricing">
            <Button variant="secondary" size="sm">
              View service packages
            </Button>
          </Link>
          <Link to="/portal/talk-to-expert">
            <Button variant="ghost" size="sm">
              Contact team about billing
            </Button>
          </Link>
        </div>
      </Surface>

      {/* CLI Integrations */}
      <Surface className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[var(--color-brand)]" />
          <h2 className="text-[15px] font-semibold">CLI integration tokens</h2>
        </div>
        <form onSubmit={handleCreateToken} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
          <div className="flex-1">
            <Input
              label="Token label"
              placeholder="e.g. Local workstation"
              value={tokenLabel}
              onChange={(e) => setTokenLabel(e.target.value)}
            />
          </div>
          <Button type="submit">
            <Plus className="w-4 h-4" />
            Create token
          </Button>
        </form>

        {revealedToken && (
          <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-verified-bg)] border border-[var(--color-verified-border)] space-y-2">
            <div className="text-[12px] font-semibold text-[var(--color-verified)]">
              Copy this token now — it will not be shown again:
            </div>
            <CodeBlock label="BULWARK_TOKEN" code={revealedToken} compact />
          </div>
        )}

        <div className="divide-y divide-[var(--color-border)] border border-[var(--color-border)] rounded-[var(--radius-lg)]">
          {tokens.length === 0 ? (
            <div className="p-4 text-[12.5px] text-[var(--color-text-muted)]">No CLI tokens generated yet.</div>
          ) : (
            tokens.map((tok) => (
              <div key={tok.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-medium">{tok.label}</div>
                  <div className="text-[11.5px] font-mono text-[var(--color-text-muted)]">
                    {tok.prefix}•••• · Created {tok.createdAt}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => handleRevokeToken(tok.id)}>
                  Revoke
                </Button>
              </div>
            ))
          )}
        </div>
      </Surface>
    </div>
  );
};
