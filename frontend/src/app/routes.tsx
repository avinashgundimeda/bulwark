import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminAssessmentsPage } from '../features/admin/AdminAssessmentsPage';
import { AdminEnquiriesPage } from '../features/admin/AdminEnquiriesPage';
import { AdminFindingsPage } from '../features/admin/AdminFindingsPage';
import { AdminLayout } from '../features/admin/AdminLayout';
import { AdminOverviewPage } from '../features/admin/AdminOverviewPage';
import { AdminPricingPage } from '../features/admin/AdminPricingPage';
import { AdminTeamPage } from '../features/admin/AdminTeamPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '../features/auth/AuthPages';
import {
  PortalApplicationDetailPage,
  PortalApplicationsPage,
} from '../features/portal/PortalApplicationsPage';
import { PortalAssessmentsPage } from '../features/portal/PortalAssessmentsPage';
import { PortalEnquiriesPage } from '../features/portal/PortalEnquiriesPage';
import { PortalLayout } from '../features/portal/PortalLayout';
import { PortalOverviewPage } from '../features/portal/PortalOverviewPage';
import { PortalReportsPage } from '../features/portal/PortalReportsPage';
import { PortalSettingsPage } from '../features/portal/PortalSettingsPage';
import { PortalVulnerabilitiesPage } from '../features/portal/PortalVulnerabilitiesPage';
import { SubmitWebsitePage } from '../features/portal/SubmitWebsitePage';
import { TalkToExpertPage } from '../features/portal/TalkToExpertPage';
import { PublicAboutPage } from '../features/public/PublicAboutPage';
import { PublicContactPage } from '../features/public/PublicContactPage';
import { PublicHomePage } from '../features/public/PublicHomePage';
import { PublicLayout } from '../features/public/PublicLayout';
import { PublicPricingPage } from '../features/public/PublicPricingPage';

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

export const AppRoutes: React.FC = () => (
  <Routes>
    {/* Public Website */}
    <Route element={<PublicLayout />}>
      <Route path="/" element={<PublicHomePage />} />
      <Route path="/pricing" element={<PublicPricingPage />} />
      <Route path="/about" element={<PublicAboutPage />} />
      <Route path="/contact" element={<PublicContactPage />} />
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

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
