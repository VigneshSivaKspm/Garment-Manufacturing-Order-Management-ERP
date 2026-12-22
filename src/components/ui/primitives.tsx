import React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Shirt, CheckCircle2, AlertTriangle, Clock, XCircle, Info, ShieldAlert } from 'lucide-react'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[7px] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] shadow-sm',
        accent: 'bg-[var(--color-accent)] text-[var(--color-accent-foreground)] hover:opacity-90 shadow-sm',
        outline: 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]',
        secondary: 'bg-[var(--color-surface-secondary)] text-[var(--color-text)] hover:opacity-85',
        ghost: 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text)]',
        danger: 'bg-[var(--color-error)] text-white hover:opacity-90',
      },
      size: {
        default: 'h-9 px-3.5 py-2',
        sm: 'h-8 px-2.5 text-xs',
        lg: 'h-10 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.03)]',
        className,
      )}
      {...props}
    />
  )
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-9 w-full rounded-[7px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)] disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'flex h-9 w-full rounded-[7px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)] disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'flex min-h-[76px] w-full rounded-[7px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)]',
        className,
      )}
      {...props}
    />
  )
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-[13px] font-medium text-[var(--color-text)] leading-none', className)}
      {...props}
    />
  )
}

type StatusTone = 'success' | 'info' | 'warning' | 'error' | 'neutral' | 'accent'

function resolveStatusTone(status: string): StatusTone {
  const s = (status || '').toLowerCase()
  if (
    s.includes('approved') || s.includes('completed') || s.includes('passed') ||
    s.includes('paid') || s.includes('accepted') || s.includes('cleared') ||
    s.includes('delivered') || s.includes('active') || s.includes('operational') ||
    s.includes('converted') || s.includes('present') || s.includes('posted') ||
    s.includes('recorded') || s.includes('ready') || s.includes('running') || s.includes('resolved')
  ) {
    if (s.includes('partially') || s.includes('conditional')) return 'warning'
    if (s.includes('ready for')) return 'info'
    return 'success'
  }
  if (
    s.includes('reject') || s.includes('hold') || s.includes('overdue') ||
    s.includes('failed') || s.includes('cancelled') || s.includes('absent') ||
    s.includes('lost') || s.includes('critical') || s.includes('low stock')
  ) {
    return 'error'
  }
  if (
    s.includes('pending') || s.includes('delay') || s.includes('revision') ||
    s.includes('rework') || s.includes('awaiting') || s.includes('partial') ||
    s.includes('maintenance') || s.includes('warning') || s.includes('late') ||
    s.includes('open') || s.includes('urgent') || s.includes('investigation')
  ) {
    return 'warning'
  }
  if (
    s.includes('cutting') || s.includes('sewing') || s.includes('finishing') ||
    s.includes('packing') || s.includes('progress') || s.includes('review') ||
    s.includes('dispatch') || s.includes('issued') || s.includes('scheduled') ||
    s.includes('negotiation') || s.includes('shared') || s.includes('relaxation') ||
    s.includes('confirmed') || s.includes('setup')
  ) {
    return 'info'
  }
  return 'neutral'
}

export function StatusBadge({ status, tone }: { status: string; tone?: StatusTone }) {
  const t = tone ?? resolveStatusTone(status)
  const styles: Record<StatusTone, string> = {
    success: 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success)]/25',
    info: 'bg-[var(--color-info-bg)] text-[var(--color-info)] border-[var(--color-info)]/25',
    warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning)]/25',
    error: 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error)]/25',
    accent: 'bg-[var(--color-accent-bg)] text-[var(--color-accent)] border-[var(--color-accent)]/25',
    neutral: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  }
  const Icon =
    t === 'success' ? CheckCircle2 : t === 'error' ? XCircle : t === 'warning' ? AlertTriangle : t === 'info' ? Info : t === 'accent' ? ShieldAlert : Clock

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        styles[t],
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{status}</span>
    </span>
  )
}

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)]',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'default',
  trend,
}: {
  label: string
  value: string | number
  sublabel?: string
  icon?: React.ComponentType<{ className?: string }>
  tone?: 'default' | 'accent' | 'success' | 'warning' | 'error' | 'info'
  trend?: string
}) {
  const iconTone = {
    default: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    accent: 'bg-[var(--color-accent-bg)] text-[var(--color-accent)]',
    success: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
    warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
    error: 'bg-[var(--color-error-bg)] text-[var(--color-error)]',
    info: 'bg-[var(--color-info-bg)] text-[var(--color-info)]',
  }[tone]

  return (
    <Card className="p-4 flex flex-col justify-between gap-2.5 hover:border-[var(--color-primary)]/35 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--color-text-secondary)] leading-tight">{label}</span>
        {Icon && (
          <div className={cn('h-8 w-8 rounded-[7px] flex items-center justify-center shrink-0', iconTone)}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div>
        <div className="tabular-nums text-[26px] font-semibold leading-tight text-[var(--color-text)] tracking-tight">
          {value}
        </div>
        {(sublabel || trend) && (
          <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
            {trend && <span className="font-semibold text-[var(--color-accent)]">{trend}</span>}
            {sublabel && <span>{sublabel}</span>}
          </div>
        )}
      </div>
    </Card>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  badge?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 mb-5 border-b border-[var(--color-border)]">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-[24px] sm:text-[26px] font-semibold text-[var(--color-text)] leading-tight">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-[13px] text-[var(--color-text-secondary)] max-w-3xl">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  )
}

export function Swatch({ hex, label }: { hex: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span
        className="inline-block h-3.5 w-3.5 rounded-[4px] border border-black/15 shrink-0"
        style={{ backgroundColor: hex }}
        title={label ? `${label} (visual reference)` : 'Visual reference'}
      />
      {label && <span className="text-[var(--color-text)]">{label}</span>}
    </span>
  )
}

export function GarmentThumb({ hex = '#253B67', category = '' }: { hex?: string; category?: string }) {
  return (
    <div
      className="h-9 w-9 rounded-[7px] flex items-center justify-center shrink-0 border border-black/10 text-white shadow-inner"
      style={{ backgroundColor: hex }}
      title={category || 'Style visual reference'}
    >
      <Shirt className="h-4 w-4 opacity-90" />
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div className="h-11 w-11 rounded-full bg-[var(--color-surface-secondary)] flex items-center justify-center mb-3">
        <Shirt className="h-5 w-5 text-[var(--color-text-muted)]" />
      </div>
      <h3 className="text-sm font-semibold text-[var(--color-text)]">{title}</h3>
      <p className="text-xs text-[var(--color-text-muted)] max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function DemoNoticeBanner() {
  return (
    <div className="rounded-[7px] border border-[var(--color-accent)]/25 bg-[var(--color-accent-bg)] px-3 py-2 text-[11.5px] text-[var(--color-text)] flex items-center gap-2 no-print">
      <Info className="h-3.5 w-3.5 text-[var(--color-accent)] shrink-0" />
      <span>
        <strong>Demonstration environment:</strong> Fictional garment manufacturing data stored locally in this browser. No external servers, machine control, customs filings, or live financial transactions are performed.
      </span>
    </div>
  )
}
