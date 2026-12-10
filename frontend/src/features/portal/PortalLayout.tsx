import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppWindow,
  Bell,
  ClipboardCheck,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { BulwarkMark } from '../../components/shared/BulwarkMark';
import { formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Button } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { apiRequest } from '../../services/api';
import type { NotificationRecord } from '../../types/bulwark';

export const PortalLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  const portalTitles: Record<string, string> = {
    '/portal': 'Customer Overview — Bulwark Portal',
    '/portal/submit-website': 'Submit Website for Testing — Bulwark Portal',
    '/portal/talk-to-expert': 'Talk to an Expert — Bulwark Portal',
    '/portal/applications': 'My Applications — Bulwark Portal',
    '/portal/assessments': 'My Assessments — Bulwark Portal',
    '/portal/vulnerabilities': 'My Vulnerabilities — Bulwark Portal',
    '/portal/reports': 'My Reports — Bulwark Portal',
    '/portal/enquiries': 'My Enquiries — Bulwark Portal',
    '/portal/settings': 'Account Settings — Bulwark Portal',
  };
  usePageMeta({
    title: portalTitles[location.pathname] ?? 'Application Security Portal — Bulwark',
    description: 'Manage your authorized security assessments, findings, reports, and enquiries in Bulwark.',
  });

  const loadNotifications = async () => {
    try {
      const res = await apiRequest<{ notifications: NotificationRecord[] }>('/api/portal/overview');
      setNotifications(res.notifications);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    await apiRequest('/api/portal/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const navItems = [
    { to: '/portal', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/portal/submit-website', label: 'Test my website', icon: Globe },
    { to: '/portal/talk-to-expert', label: 'Talk to an expert', icon: UserCheck },
    { to: '/portal/applications', label: 'My applications', icon: AppWindow },
    { to: '/portal/assessments', label: 'My assessments', icon: ClipboardCheck },
    { to: '/portal/vulnerabilities', label: 'My vulnerabilities', icon: ShieldAlert },
    { to: '/portal/reports', label: 'My reports', icon: FileText },
    { to: '/portal/enquiries', label: 'My enquiries', icon: MessageSquare },
    { to: '/portal/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const Sidebar = (
    <div className="flex flex-col h-full bg-[var(--color-surface)] border-r border-[var(--color-border)]">
      <div className="px-4 h-[56px] flex items-center justify-between border-b border-[var(--color-border)]">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <BulwarkMark size={24} />
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[var(--color-text-primary)] leading-tight">Bulwark</div>
            <div className="text-[11px] text-[var(--color-text-muted)] truncate">Customer Portal</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1 text-[var(--color-text-muted)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Customer portal navigation" className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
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
                    ? 'bg-[var(--color-brand-subtle)] text-[var(--color-brand)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12.5px] font-medium text-[var(--color-text-primary)] truncate">{user?.name}</div>
          <div className="text-[11px] text-[var(--color-text-muted)] truncate">{user?.email}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          aria-label="Sign out"
          className="p-1.5 rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--color-canvas)]">
      <aside className="hidden lg:block w-[240px] shrink-0 sticky top-0 h-screen no-print">{Sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-[260px] h-full">{Sidebar}</div>
          <div className="flex-1 bg-slate-900/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[56px] bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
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
              {user?.company ? `${user.company} · Security Workspace` : 'Customer Security Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 relative">
            <Link to="/" className="hidden sm:inline text-[12.5px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Public site
            </Link>

            <button
              type="button"
              onClick={() => setNotifOpen((p) => !p)}
              aria-label="Notifications"
              className="relative p-2 rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--color-brand)]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 w-[320px] bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)] z-50 overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11.5px] text-[var(--color-brand)] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[var(--color-border)]">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-[12.5px] text-[var(--color-text-muted)]">No notifications yet.</div>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        to={n.link || '/portal'}
                        onClick={() => setNotifOpen(false)}
                        className={`block p-3 hover:bg-[var(--color-surface-inset)] ${
                          !n.isRead ? 'bg-[var(--color-brand-subtle)]/40' : ''
                        }`}
                      >
                        <div className="text-[12.5px] font-medium text-[var(--color-text-primary)]">{n.title}</div>
                        <div className="text-[11.5px] text-[var(--color-text-secondary)] mt-0.5">{n.body}</div>
                        <div className="text-[10.5px] text-[var(--color-text-muted)] mt-1">
                          {formatRelativeDate(n.createdAt)}
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}

            <Link to="/portal/submit-website">
              <Button size="sm">Test website</Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1240px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
