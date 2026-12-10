import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldAlert } from 'lucide-react';
import { Button, Surface } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';

export const NotFoundPage: React.FC = () => {
  const { user } = useAuth();

  usePageMeta({
    title: '404 Page Not Found — Bulwark',
    description: 'The requested Bulwark page could not be found.',
  });

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center p-6">
      <Surface className="max-w-[520px] w-full p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-[var(--color-surface-inset)] border border-[var(--color-border-strong)] flex items-center justify-center mx-auto text-[var(--color-brand)]">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
            Error 404
          </span>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            We couldn’t find that page
          </h1>
          <p className="text-[13.5px] text-[var(--color-text-secondary)]">
            The link you followed may be outdated or moved. Use one of the verified paths below to continue.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to homepage
            </Button>
          </Link>
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/portal') : '/register'}>
            <Button>
              {user ? 'Open dashboard' : 'Test your website'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-center gap-4 text-[12.5px] text-[var(--color-text-secondary)]">
          <Link to="/pricing" className="hover:underline">
            Pricing
          </Link>
          <Link to="/about" className="hover:underline">
            About Bulwark
          </Link>
          <Link to="/contact" className="hover:underline">
            Contact support
          </Link>
        </div>
      </Surface>
    </div>
  );
};
