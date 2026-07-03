// ═══════════════════════════════════════════════════════
// components/ui/index.tsx — All shared UI primitives
// ═══════════════════════════════════════════════════════
import React, { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { Loader2, X } from 'lucide-react';

// ── BUTTON ────────────────────────────────────────────
type BtnVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'stone';
type BtnSize    = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: BtnSize;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
}

const btnVariants: Record<BtnVariant, string> = {
  primary: 'bg-amber text-white hover:bg-amber-light hover:shadow-amber hover:-translate-y-px',
  outline: 'bg-transparent border border-amber text-amber hover:bg-amber hover:text-white',
  ghost:   'bg-white/10 text-white border border-white/20 hover:bg-white/20',
  danger:  'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
  stone:   'bg-cream-dark text-stone hover:bg-stone hover:text-white',
};
const btnSizes: Record<BtnSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-5 py-2.5 text-sm gap-2',
  lg: 'px-7 py-3.5 text-base gap-2.5',
};

export function Button({ variant = 'primary', size = 'md', loading, icon, iconRight, children, className, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-sm font-semibold tracking-wide transition-all duration-200 cursor-pointer select-none border-0 outline-none',
        btnVariants[variant],
        btnSizes[size],
        (disabled || loading) && 'opacity-50 cursor-not-allowed pointer-events-none',
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={size === 'sm' ? 12 : size === 'lg' ? 18 : 14} className="animate-spin" /> : icon}
      {children}
      {!loading && iconRight}
    </button>
  );
}

// ── INPUT ─────────────────────────────────────────────
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  wrapperClass?: string;
}

export function Input({ label, error, hint, wrapperClass, className, id, ...rest }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={clsx('flex flex-col gap-1', wrapperClass)}>
      {label && <label htmlFor={inputId} className="label">{label}</label>}
      <input
        id={inputId}
        className={clsx(
          'input',
          error && 'border-red-400 ring-2 ring-red-100',
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-red-600 mt-0.5">{error}</p>}
      {hint && !error && <p className="text-xs text-stone mt-0.5">{hint}</p>}
    </div>
  );
}

// ── SELECT ────────────────────────────────────────────
interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  wrapperClass?: string;
}

export function Select({ label, error, wrapperClass, className, children, id, ...rest }: SelectProps) {
  const selId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={clsx('flex flex-col gap-1', wrapperClass)}>
      {label && <label htmlFor={selId} className="label">{label}</label>}
      <select
        id={selId}
        className={clsx('select', error && 'border-red-400', className)}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-600 mt-0.5">{error}</p>}
    </div>
  );
}

// ── TEXTAREA ──────────────────────────────────────────
interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  wrapperClass?: string;
}

export function Textarea({ label, error, wrapperClass, className, id, ...rest }: TextareaProps) {
  const taId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={clsx('flex flex-col gap-1', wrapperClass)}>
      {label && <label htmlFor={taId} className="label">{label}</label>}
      <textarea
        id={taId}
        className={clsx('input resize-y min-h-[80px]', error && 'border-red-400', className)}
        {...rest}
      />
      {error && <p className="text-xs text-red-600 mt-0.5">{error}</p>}
    </div>
  );
}

// ── BADGE ─────────────────────────────────────────────
type BadgeVariant = 'amber' | 'green' | 'red' | 'stone' | 'forest';

export function Badge({ variant = 'stone', children, className }: { variant?: BadgeVariant; children: ReactNode; className?: string }) {
  const styles: Record<BadgeVariant, string> = {
    amber:  'bg-amber/15 text-amber-dark',
    green:  'bg-green-100 text-green-800',
    red:    'bg-red-100 text-red-700',
    stone:  'bg-cream-dark text-stone',
    forest: 'bg-forest text-cream',
  };
  return (
    <span className={clsx('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide', styles[variant], className)}>
      {children}
    </span>
  );
}

// ── CARD ──────────────────────────────────────────────
export function Card({ children, className, onClick, hover = true }: {
  children: ReactNode; className?: string; onClick?: () => void; hover?: boolean;
}) {
  return (
    <div
      className={clsx(
        'bg-white rounded-lg shadow-card border border-cream-dark overflow-hidden transition-all duration-200',
        hover && 'hover:shadow-card-lg hover:-translate-y-0.5',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

// ── MODAL ─────────────────────────────────────────────
export function Modal({ open, onClose, title, children, maxWidth = 'max-w-md' }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={clsx('modal-box', maxWidth)}>
        <div className="modal-header">
          <h3 className="font-display text-display-sm text-amber tracking-wider">{title}</h3>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-amber flex items-center justify-center transition-colors"
          >
            <X size={15} className="text-white" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ── SPINNER ───────────────────────────────────────────
export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={clsx('animate-spin text-amber', className)} />;
}

// ── SKELETON ──────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={clsx('rounded animate-shimmer', className)}
      style={{
        background: 'linear-gradient(90deg, #E8E0D0 25%, #F5F0E8 50%, #E8E0D0 75%)',
        backgroundSize: '200% 100%',
      }}
    />
  );
}

// ── SECTION HEADER ─────────────────────────────────────
export function SectionHeader({ eyebrow, title, subtitle, action }: {
  eyebrow?: string; title: string; subtitle?: string; action?: ReactNode;
}) {
  return (
    <div className="flex justify-between items-end mb-6">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="font-display text-display-md text-charcoal">{title}</h2>
        {subtitle && <p className="text-stone text-sm mt-0.5">{subtitle}</p>}
        <div className="slash-rule" />
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ── EMPTY STATE ────────────────────────────────────────
export function EmptyState({ icon, title, description, action }: {
  icon: ReactNode; title: string; description?: string; action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-stone/40 mb-4">{icon}</div>
      <h3 className="font-semibold text-charcoal text-base mb-1">{title}</h3>
      {description && <p className="text-stone text-sm max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ── ALERT ─────────────────────────────────────────────
type AlertVariant = 'success' | 'error' | 'warning' | 'info';

export function Alert({ variant, children, className }: {
  variant: AlertVariant; children: ReactNode; className?: string;
}) {
  const styles: Record<AlertVariant, string> = {
    success: 'bg-green-50 border-green-300 text-green-800',
    error:   'bg-red-50 border-red-300 text-red-800',
    warning: 'bg-amber/10 border-amber/30 text-amber-dark',
    info:    'bg-blue-50 border-blue-300 text-blue-800',
  };
  return (
    <div className={clsx('flex gap-2.5 p-3.5 rounded-sm border text-sm', styles[variant], className)}>
      {children}
    </div>
  );
}

// ── STAT CARD ──────────────────────────────────────────
export function StatCard({ label, value, trend, accentColor = 'amber' }: {
  label: string; value: string | number; trend?: string; accentColor?: string;
}) {
  const accents: Record<string, string> = {
    amber: 'border-amber', green: 'border-success', red: 'border-danger', forest: 'border-forest',
  };
  return (
    <div className={clsx('bg-white rounded-md shadow-card p-5 border-l-4', accents[accentColor] || accents.amber)}>
      <p className="label">{label}</p>
      <p className="font-display text-[36px] text-charcoal leading-none mt-1">{value}</p>
      {trend && <p className="text-xs text-success mt-2 flex items-center gap-1">{trend}</p>}
    </div>
  );
}

// ── COUNTER ───────────────────────────────────────────
export function Counter({ value, min = 1, max = 20, onChange }: {
  value: number; min?: number; max?: number; onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="w-8 h-8 rounded-full bg-cream-dark hover:bg-amber hover:text-white text-charcoal text-lg font-bold flex items-center justify-center transition-all"
        disabled={value <= min}
      >−</button>
      <span className="font-display text-display-sm text-charcoal min-w-[32px] text-center">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="w-8 h-8 rounded-full bg-cream-dark hover:bg-amber hover:text-white text-charcoal text-lg font-bold flex items-center justify-center transition-all"
        disabled={value >= max}
      >+</button>
      <span className="text-xs text-stone">max {max}</span>
    </div>
  );
}

// ── RATING STARS ──────────────────────────────────────
export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" fill={i <= Math.round(rating) ? '#C8842A' : '#E8E0D0'}>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
      ))}
    </div>
  );
}
