import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import clsx from 'clsx';
import { AlertTriangle, Check, Info, Loader2, X } from 'lucide-react';
import { useI18n } from '@/i18n';

type ButtonVariant = 'primary' | 'default' | 'ghost' | 'danger' | 'link';

export function Button({
  variant = 'default',
  size = 'md',
  loading,
  icon,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={clsx(
        'btn',
        variant === 'primary' && 'btn-primary',
        variant === 'ghost' && 'btn-ghost',
        variant === 'danger' && 'btn-danger',
        variant === 'link' && 'btn-link',
        size === 'sm' && 'btn-sm',
        size === 'lg' && 'btn-lg',
        className
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 size={15} className="spin" /> : icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx('icon-btn', className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error && <span className="small faint">{hint}</span>}
      {error && (
        <span className="field-error" role="alert">
          <AlertTriangle size={12} /> {error}
        </span>
      )}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx('input', className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={clsx('select', className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx('textarea', className)} {...props} />;
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <span>{label}</span>
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <input
      type="range"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

const STATUS_TONE: Record<string, string> = {
  Low: 'low',
  Moderate: 'moderate',
  High: 'high',
  Critical: 'critical',
  Watch: 'warn',
  Elevated: 'high',
  Severe: 'loss',
  Suggested: 'outline',
  Reviewed: 'accent',
  Approved: 'gain',
  Rejected: 'loss',
  Published: 'accent',
  Draft: 'outline',
  InReview: 'accent',
  Planned: 'outline',
  Ongoing: 'accent',
  Completed: 'gain',
  OnHold: 'warn',
  Online: 'gain',
  Offline: 'loss',
  Operational: 'gain',
  Degraded: 'warn',
  Scheduled: 'outline',
  Candidate: 'outline',
  Monitoring: 'accent',
  'Under review': 'accent',
  'Plan prepared': 'gain',
};

export function Chip({
  tone = '',
  children,
  dot,
  className,
}: {
  tone?: string;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={clsx('chip', tone && `chip-${tone}`, className)}>
      {dot && <span className="dot" />}
      {children}
    </span>
  );
}

export function StatusChip({ status, dot = true }: { status: string; dot?: boolean }) {
  const { t } = useI18n();
  const tone = STATUS_TONE[status] ?? 'outline';
  const review = ['Suggested', 'Reviewed', 'Approved'].includes(status);
  return (
    <span className={clsx('chip', `chip-${tone}`)}>
      {dot &&
        (review ? (
          <span
            className={clsx('status-dot', status === 'Suggested' && 'hollow')}
            aria-hidden
          />
        ) : (
          <span className="dot" />
        ))}
      {t(`status.${status}` as never, status)}
    </span>
  );
}

export function Delta({
  value,
  suffix = '',
  invert = false,
}: {
  value: number;
  suffix?: string;
  invert?: boolean;
}) {
  if (Math.abs(value) < 0.05) return <span className="delta flat">—</span>;
  const positive = invert ? value < 0 : value > 0;
  return (
    <span className={clsx('delta', positive ? 'up' : 'down')}>
      {value > 0 ? '▲' : '▼'} {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  );
}

export function ReviewDelta({ value }: { value: number }) {
  const up = value > 0;
  return (
    <span className={clsx('delta', up ? 'up' : 'down')}>
      {up ? '▲' : '▼'} {Math.abs(value).toFixed(1)}
    </span>
  );
}

export function Tabs({
  items,
  active,
  onChange,
}: {
  items: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          role="tab"
          type="button"
          aria-selected={active === item.id}
          className={clsx('tab', active === item.id && 'active')}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count !== undefined && <span className="count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PageHead({
  kicker,
  title,
  subtitle,
  actions,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div>
        {kicker && <div className="label kicker">{kicker}</div>}
        <h1>{title}</h1>
        {subtitle && (
          <p className="muted" style={{ marginTop: 6, maxWidth: '68ch' }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="row-wrap">{actions}</div>}
    </header>
  );
}

export function SectionTitle({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {hint && (
          <p className="small faint" style={{ marginTop: 2 }}>
            {hint}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function Kpi({
  label,
  value,
  note,
  delta,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  delta?: ReactNode;
}) {
  return (
    <div className="kpi">
      <div className="label">{label}</div>
      <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
        <span className="kpi-value">{value}</span>
        {delta}
      </div>
      {note && <div className="small faint" style={{ marginTop: 2 }}>{note}</div>}
    </div>
  );
}

export function Skeleton({ height = 16, width = '100%' }: { height?: number; width?: string | number }) {
  return <div className="skeleton" style={{ height, width }} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="row" style={{ padding: '12px 14px', gap: 20 }}>
          <Skeleton height={12} width={`${20 + ((i * 7) % 26)}%`} />
          <Skeleton height={12} width="14%" />
          <Skeleton height={12} width="12%" />
          <Skeleton height={12} width="10%" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="empty">
      {icon && <div style={{ marginBottom: 8, color: 'var(--text-tertiary)' }}>{icon}</div>}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function Banner({
  tone = '',
  children,
  icon,
}: {
  tone?: '' | 'warn' | 'accent';
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className={clsx('banner', tone)}>
      {icon ?? <Info size={15} />}
      <div>{children}</div>
    </div>
  );
}

export function Trust({
  source,
  date,
  resolution,
  cadence,
  confidence,
}: {
  source: string;
  date?: string;
  resolution?: string;
  cadence?: string;
  confidence?: string;
}) {
  return (
    <div className="trust" title={`${source}${date ? ` · ${date}` : ''}${resolution ? ` · ${resolution}` : ''}`}>
      <span>{source}</span>
      {date && <span>· {date}</span>}
      {resolution && <span>· {resolution}</span>}
      {confidence && <span>· {confidence}</span>}
      {!resolution && cadence && <span>· {cadence}</span>}
    </div>
  );
}

export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: string }) {
  return (
    <div
      style={{
        height: 4,
        borderRadius: 999,
        background: 'var(--surface-3)',
        overflow: 'hidden',
      }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        style={{
          height: '100%',
          width: `${Math.min(100, Math.max(0, value))}%`,
          borderRadius: 999,
          background: `var(--${tone})`,
          transition: 'width var(--dur-expressive) var(--ease-standard)',
        }}
      />
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="row" role="status" aria-live="polite" style={{ padding: '16px 0' }}>
      <Loader2 size={16} className="spin" />
      {label && <span className="small muted">{label}</span>}
    </div>
  );
}

export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="inline-error" role="alert">
      <AlertTriangle size={15} />
      <span>{message}</span>
      {onRetry && (
        <Button variant="link" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}

export function CheckMark({ children }: { children: ReactNode }) {
  return (
    <span className="row" style={{ gap: 6 }}>
      <Check size={14} /> {children}
    </span>
  );
}

export function CloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <IconButton label={label} onClick={onClick} className="right">
      <X size={17} />
    </IconButton>
  );
}
