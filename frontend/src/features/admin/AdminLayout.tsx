import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { BulwarkMark } from '../../components/shared/BulwarkMark';
import { Badge } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const adminTitles: Record<string, string> = {
    '/admin': 'Operations Overview — Bulwark Admin',
    '/admin/assessments': 'Assessment Requests — Bulwark Admin',
    '/admin/enquiries': 'Customer Enquiries — Bulwark Admin',
    '/admin/findings': 'Vulnerabilities & Retests — Bulwark Admin',
    '/admin/pricing': 'Pricing Management — Bulwark Admin',
    '/admin/team': 'Team Management — Bulwark Admin',
  };
  usePageMeta({
    title: adminTitles[location.pathname] ?? 'Admin Console — Bulwark',
    description: 'Internal Bulwark administration workspace.',
  });

  const navItems = [
    { to: '/admin', label: 'Operations overview', icon: LayoutDashboard, end: true },
    { to: '/admin/assessments', label: 'Assessment requests', icon: ClipboardCheck },
    { to: '/admin/enquiries', label: 'Customer enquiries', icon: MessageSquare },
    { to: '/admin/findings', label: 'Vulnerabilities & retests', icon: ShieldAlert },
    { to: '/admin/pricing', label: 'Pricing management', icon: DollarSign },
    { to: '/admin/team', label: 'Team management', icon: Users },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const Sidebar = (
    <div className="flex flex-col h-full bg-[var(--color-dark)] text-slate-200 border-r border-[var(--color-dark-border)]">
      <div className="px-4 h-[56px] flex items-center justify-between border-b border-[var(--color-dark-border)]">
        <Link to="/admin" className="flex items-center gap-2.5">
          <BulwarkMark size={24} />
          <div>
            <div className="text-[14px] font-semibold text-white leading-tight">Bulwark</div>
            <div className="text-[11px] font-mono text-blue-400">Admin Console</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="lg:hidden p-1 text-slate-400"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium rounded-[var(--radius-md)] transition-colors ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                    : 'text-slate-300 hover:bg-[var(--color-dark-surface)] hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--color-dark-border)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12.5px] font-medium text-white truncate">{user?.name}</div>
          <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          aria-label="Sign out"
          className="p-1.5 rounded-[var(--radius-md)] text-slate-400 hover:text-white hover:bg-[var(--color-dark-surface)] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--color-canvas)]">
      <aside className="hidden lg:block w-[240px] shrink-0 sticky top-0 h-screen">{Sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full">{Sidebar}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[56px] bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 -ml-1.5 rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">
              Internal Administration
            </span>
            <Badge tone="brand">Admin role</Badge>
          </div>

          <Link to="/" className="text-[12.5px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
            View public website →
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1280px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
