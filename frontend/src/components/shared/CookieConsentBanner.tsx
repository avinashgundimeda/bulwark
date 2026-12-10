import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { Button } from '../ui/Primitives';
import {
  getCookieConsent,
  setCookieConsent,
  type CookieConsentState,
} from '../../services/analytics';

export const OPEN_COOKIE_SETTINGS_EVENT = 'bulwark:open-cookie-settings';

export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

export const CookieConsentBanner: React.FC = () => {
  const [consent, setConsent] = useState<CookieConsentState | null>(() => getCookieConsent());
  const [open, setOpen] = useState(() => getCookieConsent() === null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const handler = () => {
      setConsent(getCookieConsent());
      setShowDetails(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handler);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handler);
  }, []);

  if (!open) return null;

  const save = (analytics: boolean) => {
    const saved = setCookieConsent(analytics);
    setConsent(saved);
    setOpen(false);
    setShowDetails(false);
  };

  return (
    <aside
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-[460px] z-50 rounded-[var(--radius-xl)] bg-[var(--color-dark)] text-slate-100 border border-slate-700 shadow-[var(--shadow-md)] p-4 sm:p-5 no-print"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cookie className="w-4 h-4 text-blue-400 shrink-0" />
          <h2 className="text-[14px] font-semibold text-white">Cookie & privacy preferences</h2>
        </div>
        {consent !== null && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close cookie preferences"
            className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300">
        Bulwark uses essential cookies for secure authentication. With your permission, we also collect anonymous page
        performance metrics. Read our{' '}
        <Link to="/privacy-policy" className="underline text-white hover:text-blue-300">
          Privacy Policy
        </Link>{' '}
        and{' '}
        <Link to="/terms" className="underline text-white hover:text-blue-300">
          Terms
        </Link>
        .
      </p>

      {showDetails && (
        <div className="mt-3 p-3 rounded-[var(--radius-md)] bg-[var(--color-dark-surface)] border border-[var(--color-dark-border)] space-y-2 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-100">Essential session cookies</span>
            <span className="font-mono text-[11px] text-blue-300">Always active</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-100">Performance & usage analytics</span>
            <span className="font-mono text-[11px] text-slate-300">
              {consent?.analytics ? 'Enabled' : 'Disabled until accepted'}
            </span>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="text-[12px] text-slate-300 hover:text-white underline cursor-pointer"
        >
          {showDetails ? 'Hide details' : 'Manage details'}
        </button>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => save(false)}>
            Essential only
          </Button>
          <Button size="sm" onClick={() => save(true)}>
            Accept all
          </Button>
        </div>
      </div>
    </aside>
  );
};
