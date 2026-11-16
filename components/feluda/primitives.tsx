import { cn } from '@/lib/utils'
import type { Decision } from '@/lib/feluda/types'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        {eyebrow && <p className="text-xs font-medium uppercase tracking-wider text-primary">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-xl border bg-card shadow-xs', className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            {title && <h2 className="text-sm font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: Decision }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-xs">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums',
          tone && DECISION_STYLES[tone].text,
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export const DECISION_STYLES: Record<Decision, { label: string; text: string; bg: string; dot: string; color: string }> = {
  ALLOW: { label: 'Allow', text: 'text-allow', bg: 'bg-allow-soft text-allow', dot: 'bg-allow', color: 'var(--allow)' },
  STEP_UP: { label: 'Step-up', text: 'text-stepup', bg: 'bg-stepup-soft text-stepup', dot: 'bg-stepup', color: 'var(--stepup)' },
  HOLD: { label: 'Hold for review', text: 'text-hold', bg: 'bg-hold-soft text-hold', dot: 'bg-hold', color: 'var(--hold)' },
  BLOCK: { label: 'Block', text: 'text-block', bg: 'bg-block-soft text-block', dot: 'bg-block', color: 'var(--block)' },
}

export function DecisionBadge({ decision, className }: { decision: Decision; className?: string }) {
  const s = DECISION_STYLES[decision]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium', s.bg, className)}>
      <span className={cn('size-1.5 rounded-full', s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  )
}

export function StatusPill({ status }: { status: 'active' | 'suspended' | 'revoked' }) {
  const map = {
    active: 'bg-allow-soft text-allow',
    suspended: 'bg-stepup-soft text-stepup',
    revoked: 'bg-block-soft text-block',
  }
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize', map[status])}>{status}</span>
  )
}

export function scoreTone(score: number) {
  return score >= 75 ? 'text-allow' : score >= 55 ? 'text-stepup' : score >= 35 ? 'text-hold' : 'text-block'
}

export function scoreBar(score: number) {
  return score >= 75 ? 'bg-allow' : score >= 55 ? 'bg-stepup' : score >= 35 ? 'bg-hold' : 'bg-block'
}

export function ScoreBar({ score, label }: { score: number; label: string }) {
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(score)}
    >
      <div className={cn('h-full rounded-full transition-all duration-500', scoreBar(score))} style={{ width: `${score}%` }} />
    </div>
  )
}

export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

export function formatTime(iso: string) {
  const d = new Date(iso)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')} UTC`
}
