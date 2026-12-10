import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowRight, Lock, Menu, X } from 'lucide-react';
import { BulwarkMark } from '../../components/shared/BulwarkMark';
import { CookieConsentBanner, openCookieSettings } from '../../components/shared/CookieConsentBanner';
import { Button } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';

export const PublicLayout: React.FC = () => {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref = user?.role === 'admin' ? '/admin' : '/portal';
  const primaryCtaHref = user ? (user.role === 'admin' ? '/admin' : '/portal/submit-website') : '/register';

  const navLinks = [
    { to: '/#services', label: 'Services' },
    { to: '/#how-it-works', label: 'How it works' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/about', label: 'About & Team' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-text-primary)]">
      <header className="sticky top-0 z-40 bg-[var(--color-surface)]/95 backdrop-blur-xs border-b border-[var(--color-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BulwarkMark size={26} />
            <span className="text-[16px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              Bulwark
            </span>
          </Link>

          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-6">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-[13.5px] font-medium transition-colors ${
                    isActive && !item.to.includes('#')
                      ? 'text-[var(--color-brand)] font-semibold'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link to={dashboardHref}>
                <Button size="sm">
                  {user.role === 'admin' ? 'Admin console' : 'Customer portal'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to={primaryCtaHref}>
                  <Button size="sm">
                    Test your website
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2">
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-[14px] font-medium text-[var(--color-text-secondary)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-[var(--color-border)] flex flex-col gap-2">
              {user ? (
                <Link to={dashboardHref} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">{user.role === 'admin' ? 'Admin console' : 'Customer portal'}</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Test your website</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[var(--color-dark)] text-slate-300 border-t border-[var(--color-dark-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BulwarkMark size={24} />
              <span className="text-[15px] font-semibold text-white">Bulwark</span>
            </div>
            <p className="text-[12.5px] leading-relaxed text-slate-300">
              Application security assessment, practical remediation guidance, and fix verification for modern
              builders and businesses.
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-300">
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              Authorized testing only
            </div>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400 mb-3">Platform</h3>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/#services" className="hover:text-white transition-colors">
                  Security services
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-white transition-colors">
                  How Bulwark works
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400 mb-3">Company</h3>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Bulwark
                </Link>
              </li>
              <li>
                <Link to="/about#team" className="hover:text-white transition-colors">
                  Our team
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms & conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400 mb-3">Customer Portal</h3>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create account
                </Link>
              </li>
              <li>
                <Link to="/contact?category=Expert+audit" className="hover:text-white transition-colors">
                  Talk to an expert
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Cookie preferences
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--color-dark-border)] py-4 px-4 sm:px-6 text-[12px] text-slate-400 max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Bulwark. Built for authorized application security assessments.</span>
          <span>Clear findings · Practical fixes · Verified retests</span>
        </div>
      </footer>

      <CookieConsentBanner />
    </div>
  );
};
