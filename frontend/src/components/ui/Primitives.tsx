import React, { useEffect, useRef } from 'react';
import { Check, Copy, X } from 'lucide-react';

/* ---------------- Button ---------------- */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-brand)] text-white font-medium hover:bg-[var(--color-brand-hover)] border border-transparent shadow-xs',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:bg-[var(--color-surface-muted)] shadow-xs',
  ghost:
    'bg-transparent text-[var(--color-text-secondary)] border border-transparent hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]',
  destructive:
    'bg-[var(--color-blocker)] text-white hover:bg-[#B91C1C] border border-transparent shadow-xs',
  success:
    'bg-[var(--color-verified)] text-white hover:bg-[#047857] border border-transparent shadow-xs',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-[12px] gap-1.5 rounded-[var(--radius-md)]',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-[var(--radius-md)]',
  lg: 'h-10 px-4 text-[14px] gap-2 rounded-[var(--radius-md)]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-[var(--duration-fast)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
        />
      )}
      {children}
    </button>
  );
};

/* ---------------- Badge ---------------- */

export type BadgeTone = 'neutral' | 'brand' | 'blocker' | 'warning' | 'verified';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  brand: 'bg-[var(--color-brand-subtle)] text-[var(--color-brand)] border-[var(--color-brand-border)]',
  blocker: 'bg-[var(--color-blocker-bg)] text-[var(--color-blocker)] border-[var(--color-blocker-border)]',
  warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]',
  verified: 'bg-[var(--color-verified-bg)] text-[var(--color-verified)] border-[var(--color-verified-border)]',
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'neutral', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium leading-4 border rounded-[var(--radius-sm)] whitespace-nowrap ${badgeTones[tone]} ${className}`}
  >
    {children}
  </span>
);

/* ---------------- Form Controls ---------------- */

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, hint, error, id, className = '', ...rest }) => {
  const inputId = id ?? (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[13px] font-medium text-[var(--color-text-primary)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`h-9 w-full px-3 text-[13px] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] border rounded-[var(--radius-md)] transition-colors ${
          error
            ? 'border-[var(--color-blocker)] focus-visible:outline-[var(--color-blocker)]'
            : 'border-[var(--color-border-strong)] hover:border-[var(--color-text-muted)]'
        } disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-muted)] ${className}`}
        {...rest}
      />
      {error && <p className="text-[12px] text-[var(--color-blocker)]">{error}</p>}
      {!error && hint && <p className="text-[12px] text-[var(--color-text-muted)]">{hint}</p>}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({ label, hint, error, id, className = '', ...rest }) => {
  const inputId = id ?? (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[13px] font-medium text-[var(--color-text-primary)]">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`w-full px-3 py-2 text-[13px] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] border rounded-[var(--radius-md)] transition-colors ${
          error ? 'border-[var(--color-blocker)]' : 'border-[var(--color-border-strong)]'
        } ${className}`}
        {...rest}
      />
      {error && <p className="text-[12px] text-[var(--color-blocker)]">{error}</p>}
      {!error && hint && <p className="text-[12px] text-[var(--color-text-muted)]">{hint}</p>}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
}

export const Select: React.FC<SelectProps> = ({ label, hint, id, className = '', children, ...rest }) => {
  const selectId = id ?? (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-[13px] font-medium text-[var(--color-text-primary)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`h-9 px-2.5 text-[13px] bg-[var(--color-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] rounded-[var(--radius-md)] ${className}`}
        {...rest}
      >
        {children}
      </select>
      {hint && <p className="text-[12px] text-[var(--color-text-muted)]">{hint}</p>}
    </div>
  );
};

/* ---------------- Code Block with Copy ---------------- */

interface CodeBlockProps {
  label?: string;
  code: string;
  compact?: boolean;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ label, code, compact = false }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] overflow-hidden bg-[var(--color-code-bg)]">
      {label && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-[var(--color-code-surface)] border-b border-slate-700/80">
          <span className="text-[11px] font-mono text-slate-300">{label}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer px-1.5 py-0.5 rounded hover:bg-slate-800 transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
      <pre
        className={`m-0 font-mono text-[12px] leading-relaxed text-[var(--color-code-text)] overflow-x-auto ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
};

/* ---------------- Accessible Modal Dialog ---------------- */

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  maxWidthClass = 'max-w-lg',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`w-full ${maxWidthClass} bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-xl)] shadow-[var(--shadow-md)] overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--color-border)]">
          <div>
            <h2 id="modal-title" className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {title}
            </h2>
            {description && (
              <p className="text-[12.5px] text-[var(--color-text-secondary)] mt-0.5">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

/* ---------------- Surface Panel ---------------- */

export const Surface: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div
    className={`bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-xs)] ${className}`}
  >
    {children}
  </div>
);
