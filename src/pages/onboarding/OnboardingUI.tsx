// Small building blocks for the question-based sign-up, in HafiConnect's existing style
// (brand red #E5252A, rounded-xl surfaces, dark mode through useDarkMode).
import { useDarkMode } from '@/context/DarkMode';
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Info } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import type { Option } from './onboardingModel';

export function useTone() {
  const { darkMode } = useDarkMode();
  return {
    dark: darkMode,
    heading: darkMode ? 'text-white' : 'text-[#151515]',
    muted: darkMode ? 'text-gray-400' : 'text-gray-600',
    subtle: darkMode ? 'text-gray-500' : 'text-gray-500',
    input: darkMode
      ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
      : 'bg-[#F5F5F5] border-[#E5E5E5] text-[#151515] placeholder-gray-400',
    card: darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-[#E5E5E5]',
    divider: darkMode ? 'border-gray-800' : 'border-[#E5E5E5]',
  };
}

export function Progress({ current, total }: { current: number; total: number }) {
  const t = useTone();
  return (
    <div className="mb-5" aria-label={`Step ${current} of ${total}`}>
      <div className="flex items-center justify-between mb-2">
        <span className={`text-[11px] font-bold uppercase tracking-wider ${t.muted}`}>
          Step {current} of {total}
        </span>
      </div>
      <div className={`h-1.5 w-full rounded-full overflow-hidden ${t.dark ? 'bg-gray-800' : 'bg-[#EDEDED]'}`}>
        <div
          className="h-full bg-[#E5252A] rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${Math.round((current / total) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function StepHeading({ title, subtitle, description }: { title: string; subtitle?: string; description?: string }) {
  const t = useTone();
  return (
    <div className="mb-5">
      <h1 className={`text-xl sm:text-2xl font-extrabold tracking-tight ${t.heading}`} tabIndex={-1} data-step-heading>
        {title}
      </h1>
      {subtitle && <p className={`mt-1 text-sm font-semibold ${t.dark ? 'text-gray-200' : 'text-gray-800'}`}>{subtitle}</p>}
      {description && <p className={`mt-1 text-sm leading-relaxed ${t.muted}`}>{description}</p>}
    </div>
  );
}

export function Question({ title, hint, error, children, id }: { title: string; hint?: string; error?: string; children: ReactNode; id?: string }) {
  const t = useTone();
  return (
    <fieldset className="mb-5" aria-describedby={error && id ? `${id}-error` : undefined}>
      <legend className={`text-sm font-bold mb-1 ${t.heading}`}>{title}</legend>
      {hint && <p className={`text-xs mb-2.5 ${t.muted}`}>{hint}</p>}
      {!hint && <div className="mb-2" />}
      {children}
      {error && <FieldError id={id ? `${id}-error` : undefined}>{error}</FieldError>}
    </fieldset>
  );
}

export function FieldError({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-[#E5252A]">
      <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

type ChoiceCardProps = {
  selected: boolean;
  onToggle: () => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  multi?: boolean;
  disabled?: boolean;
  badge?: string;
  compact?: boolean;
};

export function ChoiceCard({ selected, onToggle, title, description, icon, multi, disabled, badge, compact }: ChoiceCardProps) {
  const t = useTone();
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && onToggle()}
      className={`w-full text-left flex items-start gap-3 rounded-xl border transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5252A]/40 ${
        compact ? 'p-3' : 'p-4'
      } ${
        disabled
          ? `${t.dark ? 'border-gray-800 bg-gray-800/30' : 'border-[#E5E5E5] bg-[#FAFAFA]'} opacity-60 cursor-not-allowed`
          : selected
            ? `border-[#E5252A] ${t.dark ? 'bg-red-950/30' : 'bg-[#FDF2F2]'}`
            : `${t.dark ? 'border-gray-800 bg-gray-800/40 hover:border-gray-600' : 'border-[#E5E5E5] bg-white hover:border-gray-300'}`
      }`}
    >
      {icon && (
        <span
          className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
            selected ? 'bg-[#E5252A] text-white' : t.dark ? 'bg-gray-800 text-gray-300' : 'bg-[#F5F5F5] text-gray-600'
          }`}
          aria-hidden
        >
          {icon}
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className={`flex items-center gap-2 text-sm font-bold ${selected ? 'text-[#E5252A]' : t.heading}`}>
          {title}
          {badge && (
            <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${t.dark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
              {badge}
            </span>
          )}
        </span>
        {description && <span className={`block mt-0.5 text-xs leading-relaxed ${t.muted}`}>{description}</span>}
      </span>
      <span
        aria-hidden
        className={`flex-shrink-0 mt-0.5 w-5 h-5 flex items-center justify-center border transition-colors ${
          multi ? 'rounded-md' : 'rounded-full'
        } ${selected ? 'bg-[#E5252A] border-[#E5252A] text-white' : t.dark ? 'border-gray-600' : 'border-gray-300'}`}
      >
        {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
      </span>
    </button>
  );
}

export function SingleChoice({ options, value, onChange, label }: { options: Option[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2">
      {options.map((o) => (
        <ChoiceCard key={o.value} compact selected={value === o.value} onToggle={() => onChange(o.value)} title={o.label} description={o.description} />
      ))}
    </div>
  );
}

export function MultiChoice({ options, values, onChange, label, columns }: { options: Option[]; values: string[]; onChange: (v: string[]) => void; label: string; columns?: boolean }) {
  const toggle = (v: string) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  return (
    <div role="group" aria-label={label} className={`grid gap-2 ${columns ? 'sm:grid-cols-2' : ''}`}>
      {options.map((o) => (
        <ChoiceCard key={o.value} compact multi selected={values.includes(o.value)} onToggle={() => toggle(o.value)} title={o.label} description={o.description} />
      ))}
    </div>
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  prefix?: string;
  trailing?: ReactNode;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, prefix, trailing, className, id, ...rest },
  ref
) {
  const t = useTone();
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={`mb-5 ${className || ''}`}>
      <label htmlFor={inputId} className={`block text-sm font-bold mb-1 ${t.heading}`}>
        {label}
      </label>
      {hint && <p className={`text-xs mb-2 ${t.muted}`}>{hint}</p>}
      <div className="flex gap-2">
        <div
          className={`flex-1 flex items-center rounded-xl border transition-colors focus-within:ring-2 focus-within:ring-[#E5252A]/20 focus-within:border-[#E5252A] ${t.input} ${
            error ? '!border-[#E5252A]' : ''
          }`}
        >
          {prefix && <span className={`pl-3.5 pr-1 text-sm font-semibold select-none ${t.muted}`}>{prefix}</span>}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className={`w-full min-w-0 bg-transparent py-3 ${prefix ? 'pl-1' : 'pl-3.5'} pr-3.5 text-base sm:text-sm rounded-xl focus:outline-none disabled:opacity-60`}
            {...rest}
          />
        </div>
        {trailing}
      </div>
      {error && <FieldError id={`${inputId}-error`}>{error}</FieldError>}
    </div>
  );
});

export function PasswordField({ label, value, onChange, error, autoComplete, hint }: { label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  const t = useTone();
  const id = useId();
  return (
    <div className="mb-5">
      <label htmlFor={id} className={`block text-sm font-bold mb-1 ${t.heading}`}>
        {label}
      </label>
      {hint && <p className={`text-xs mb-2 ${t.muted}`}>{hint}</p>}
      <div
        className={`flex items-center rounded-xl border focus-within:ring-2 focus-within:ring-[#E5252A]/20 focus-within:border-[#E5252A] ${t.input} ${
          error ? '!border-[#E5252A]' : ''
        }`}
      >
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full min-w-0 bg-transparent py-3 pl-3.5 pr-2 text-base sm:text-sm rounded-xl focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
          className={`px-3 py-3 ${t.muted} hover:text-[#E5252A] focus:outline-none focus-visible:text-[#E5252A]`}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'success' | 'error' | 'warning'; children: ReactNode }) {
  const t = useTone();
  const styles = {
    info: t.dark ? 'bg-gray-800/60 border-gray-700 text-gray-200' : 'bg-[#F5F5F5] border-[#E5E5E5] text-gray-700',
    success: 'bg-green-500/10 border-green-500/25 text-green-700 dark:text-green-400',
    error: 'bg-red-500/10 border-red-500/20 text-[#E5252A]',
    warning: 'bg-amber-500/10 border-amber-500/25 text-amber-700',
  }[tone];
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-medium leading-relaxed ${styles}`}>
      <Icon className="w-4 h-4 flex-shrink-0 mt-px" aria-hidden />
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function PrimaryButton({ children, disabled, loading, onClick, type = 'button', className = '' }: { children: ReactNode; disabled?: boolean; loading?: boolean; onClick?: () => void; type?: 'button' | 'submit'; className?: string }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-bold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5252A]/40 focus-visible:ring-offset-2 ${
        disabled || loading ? 'bg-gray-400 dark:bg-gray-700 cursor-not-allowed' : 'bg-[#E5252A] hover:bg-[#c91d22] active:scale-[0.99]'
      } ${className}`}
    >
      {loading && <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

export function SecondaryButton({ children, onClick, disabled, className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
  const t = useTone();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5252A]/40 disabled:opacity-50 disabled:cursor-not-allowed ${
        t.dark ? 'border-gray-700 text-white bg-gray-800 hover:border-gray-500' : 'border-[#E5E5E5] text-[#151515] bg-white hover:border-gray-400'
      } ${className}`}
    >
      {children}
    </button>
  );
}
