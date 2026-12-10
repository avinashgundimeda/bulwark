import { apiRequest } from './api';

const CONSENT_KEY = 'bulwark_cookie_consent_v1';

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  updatedAt: string;
}

export function getCookieConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.analytics !== 'boolean') return null;
    return {
      essential: true,
      analytics: parsed.analytics,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function setCookieConsent(analytics: boolean): CookieConsentState {
  const state: CookieConsentState = {
    essential: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
  return state;
}

function getViewportCategory(): 'mobile' | 'tablet' | 'desktop' {
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function trackPageView(path: string) {
  const consent = getCookieConsent();
  if (!consent?.analytics) return;
  void apiRequest('/api/public/analytics', {
    method: 'POST',
    body: JSON.stringify({
      eventType: 'page_view',
      path,
      viewport: getViewportCategory(),
    }),
  }).catch(() => {});
}

export function trackCtaClick(label: string, path: string) {
  const consent = getCookieConsent();
  if (!consent?.analytics) return;
  void apiRequest('/api/public/analytics', {
    method: 'POST',
    body: JSON.stringify({
      eventType: 'cta_click',
      path,
      label,
      viewport: getViewportCategory(),
    }),
  }).catch(() => {});
}

export function trackNavigationPerf(path: string) {
  const consent = getCookieConsent();
  if (!consent?.analytics) return;
  if (typeof performance === 'undefined' || !performance.getEntriesByType) return;
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav || nav.loadEventEnd <= 0) return;

  void apiRequest('/api/public/analytics', {
    method: 'POST',
    body: JSON.stringify({
      eventType: 'web_vital',
      path,
      loadMs: Math.round(nav.loadEventEnd - nav.startTime),
      ttfbMs: Math.round(nav.responseStart - nav.requestStart),
      viewport: getViewportCategory(),
    }),
  }).catch(() => {});
}
