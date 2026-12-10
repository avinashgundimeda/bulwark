import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PublicHomePage } from '../features/public/PublicHomePage';
import { PublicLayout } from '../features/public/PublicLayout';
import { trackNavigationPerf, trackPageView } from '../services/analytics';

/* Route-level code splitting for faster initial load */
const PublicPricingPage = lazy(() =>
  import('../features/public/PublicPricingPage').then((m) => ({ default: m.PublicPricingPage })),
);
const PublicAboutPage = lazy(() =>
  import('../features/public/PublicAboutPage').then((m) => ({ default: m.PublicAboutPage })),
);
const PublicContactPage = lazy(() =>
  import('../features/public/PublicContactPage').then((m) => ({ default: m.PublicContactPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('../features/public/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsPage = lazy(() => import('../features/public/TermsPage').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() =>
  import('../features/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

const LoginPage = lazy(() => import('../features/auth/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('../features/auth/AuthPages').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() =>
  import('../features/auth/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('../features/auth/AuthPages').then((m) => ({ default: m.ResetPasswordPage })),
);

const PortalLayout = lazy(() =>
  import('../features/portal/PortalLayout').then((m) => ({ default: m.PortalLayout })),
);
const PortalOverviewPage = lazy(() =>
  import('../features/portal/PortalOverviewPage').then((m) => ({ default: m.PortalOverviewPage })),
);
const SubmitWebsitePage = lazy(() =>
  import('../features/portal/SubmitWebsitePage').then((m) => ({ default: m.SubmitWebsitePage })),
);
const TalkToExpertPage = lazy(() =>
  import('../features/portal/TalkToExpertPage').then((m) => ({ default: m.TalkToExpertPage })),
);
const PortalApplicationsPage = lazy(() =>
  import('../features/portal/PortalApplicationsPage').then((m) => ({ default: m.PortalApplicationsPage })),
);
const PortalApplicationDetailPage = lazy(() =>
  import('../features/portal/PortalApplicationsPage').then((m) => ({ default: m.PortalApplicationDetailPage })),
);
const PortalAssessmentsPage = lazy(() =>
  import('../features/portal/PortalAssessmentsPage').then((m) => ({ default: m.PortalAssessmentsPage })),
);
const PortalVulnerabilitiesPage = lazy(() =>
  import('../features/portal/PortalVulnerabilitiesPage').then((m) => ({ default: m.PortalVulnerabilitiesPage })),
);
const PortalReportsPage = lazy(() =>
  import('../features/portal/PortalReportsPage').then((m) => ({ default: m.PortalReportsPage })),
);
const PortalEnquiriesPage = lazy(() =>
  import('../features/portal/PortalEnquiriesPage').then((m) => ({ default: m.PortalEnquiriesPage })),
);
const PortalSettingsPage = lazy(() =>
  import('../features/portal/PortalSettingsPage').then((m) => ({ default: m.PortalSettingsPage })),
);

const AdminLayout = lazy(() =>
  import('../features/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminOverviewPage = lazy(() =>
  import('../features/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage })),
);
const AdminAssessmentsPage = lazy(() =>
  import('../features/admin/AdminAssessmentsPage').then((m) => ({ default: m.AdminAssessmentsPage })),
);
const AdminEnquiriesPage = lazy(() =>
  import('../features/admin/AdminEnquiriesPage').then((m) => ({ default: m.AdminEnquiriesPage })),
);
const AdminFindingsPage = lazy(() =>
  import('../features/admin/AdminFindingsPage').then((m) => ({ default: m.AdminFindingsPage })),
);
const AdminPricingPage = lazy(() =>
  import('../features/admin/AdminPricingPage').then((m) => ({ default: m.AdminPricingPage })),
);
const AdminTeamPage = lazy(() =>
  import('../features/admin/AdminTeamPage').then((m) => ({ default: m.AdminTeamPage })),
);

const LoadingScreen: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-[var(--color-canvas)] text-[13px] text-[var(--color-text-muted)]">
    Loading Bulwark…
  </div>
);

const RequireCustomer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <>{children}</>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/portal" replace />;
  return <>{children}</>;
};

const RedirectIfAuthenticated: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/portal'} replace />;
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const location = useLocation();
  const perfSentRef = useRef(false);

  useEffect(() => {
    trackPageView(location.pathname);
    if (!perfSentRef.current) {
      perfSentRef.current = true;
      const timer = setTimeout(() => trackNavigationPerf(location.pathname), 900);
      return () => clearTimeout(timer);
    }
  }, [location.pathname]);

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        {/* Public Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<PublicHomePage />} />
          <Route path="/pricing" element={<PublicPricingPage />} />
          <Route path="/about" element={<PublicAboutPage />} />
          <Route path="/contact" element={<PublicContactPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Route>

        {/* Auth */}
        <Route
          path="/login"
          element={
            <RedirectIfAuthenticated>
              <LoginPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfAuthenticated>
              <RegisterPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route path="/signup" element={<Navigate to="/register" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Customer Portal */}
        <Route
          path="/portal"
          element={
            <RequireCustomer>
              <PortalLayout />
            </RequireCustomer>
          }
        >
          <Route index element={<PortalOverviewPage />} />
          <Route path="submit-website" element={<SubmitWebsitePage />} />
          <Route path="talk-to-expert" element={<TalkToExpertPage />} />
          <Route path="applications" element={<PortalApplicationsPage />} />
          <Route path="applications/:appId" element={<PortalApplicationDetailPage />} />
          <Route path="assessments" element={<PortalAssessmentsPage />} />
          <Route path="vulnerabilities" element={<PortalVulnerabilitiesPage />} />
          <Route path="reports" element={<PortalReportsPage />} />
          <Route path="enquiries" element={<PortalEnquiriesPage />} />
          <Route path="settings" element={<PortalSettingsPage />} />
        </Route>

        {/* Admin Portal */}
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="assessments" element={<AdminAssessmentsPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
          <Route path="findings" element={<AdminFindingsPage />} />
          <Route path="pricing" element={<AdminPricingPage />} />
          <Route path="team" element={<AdminTeamPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};
