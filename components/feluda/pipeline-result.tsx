import { AlertTriangle, CheckCircle2, CircleDot, Fingerprint, Gauge, Scale, ShieldAlert, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PERMISSION_LABELS } from '@/lib/feluda/data'
import type { AgentReport, Finding, PipelineResult } from '@/lib/feluda/types'
import { DECISION_STYLES, DecisionBadge, ScoreBar, inr, scoreTone } from './primitives'

const FINDING_ICON: Record<Finding['impact'], { icon: typeof CheckCircle2; cls: string }> = {
  positive: { icon: CheckCircle2, cls: 'text-allow' },
  neutral: { icon: CircleDot, cls: 'text-muted-foreground' },
  negative: { icon: AlertTriangle, cls: 'text-stepup' },
  critical: { icon: XCircle, cls: 'text-block' },
}

const AGENT_ICON = {
  Identity: Fingerprint,
  Behaviour: Gauge,
  'Risk Intelligence': ShieldAlert,
  Consensus: Scale,
} as const

function TrustGauge({ score, decision }: { score: number; decision: PipelineResult['decision'] }) {
  const r = 70
  const circumference = Math.PI * r
  const offset = circumference * (1 - score / 100)
  return (
    <div className="relative mx-auto w-48">
      <svg viewBox="0 0 180 100" className="w-full" role="img" aria-label={`Trust score ${Math.round(score)} out of 100`}>
        <path d="M 20 90 A 70 70 0 0 1 160 90" fill="none" stroke="var(--muted)" strokeWidth="14" strokeLinecap="round" />
        <path
          d="M 20 90 A 70 70 0 0 1 160 90"
          fill="none"
          stroke={DECISION_STYLES[decision].color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms ease-out' }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="font-mono text-4xl font-semibold tabular-nums">{Math.round(score)}</span>
        <span className="text-xs text-muted-foreground">Trust score / 100</span>
      </div>
    </div>
  )
}

function AgentCard({ report, index }: { report: AgentReport; index: number }) {
  const Icon = AGENT_ICON[report.agent as keyof typeof AGENT_ICON] ?? CircleDot
  return (
    <div
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500"
      style={{ animationDelay: `${index * 120}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">{report.agent} Agent</p>
            <p className="text-xs text-muted-foreground">{report.summary}</p>
          </div>
        </div>
        <span className={cn('font-mono text-lg font-semibold tabular-nums', scoreTone(report.score))}>{Math.round(report.score)}</span>
      </div>
      <ScoreBar score={report.score} label={`${report.agent} score`} />
      <ul className="flex flex-col gap-2">
        {report.findings.map((f) => {
          const { icon: FIcon, cls } = FINDING_ICON[f.impact]
          return (
            <li key={f.label + f.detail} className="flex gap-2 text-xs">
              <FIcon className={cn('mt-0.5 size-3.5 shrink-0', cls)} aria-hidden="true" />
              <span>
                <span className="font-medium">{f.label}</span>
                <span className="text-muted-foreground"> — {f.detail}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function PipelineResultView({ result }: { result: PipelineResult }) {
  const s = DECISION_STYLES[result.decision]
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-5">
          <TrustGauge score={result.consensus.trustScore} decision={result.decision} />
          <DecisionBadge decision={result.decision} className="px-3 py-1 text-sm" />
          <dl className="grid w-full grid-cols-2 gap-2 text-center text-xs">
            <div className="rounded-md bg-muted p-2">
              <dt className="text-muted-foreground">Confidence</dt>
              <dd className="font-mono text-sm font-semibold">{Math.round(result.consensus.confidence)}%</dd>
            </div>
            <div className="rounded-md bg-muted p-2">
              <dt className="text-muted-foreground">Fraud prob.</dt>
              <dd className="font-mono text-sm font-semibold">{(result.risk.fraudProbability * 100).toFixed(1)}%</dd>
            </div>
          </dl>
          <p className="text-center font-mono text-[11px] text-muted-foreground">
            {result.sessionId} · {result.totalLatencyMs.toFixed(2)} ms
          </p>
        </div>

        <div className={cn('flex flex-col gap-3 rounded-xl border p-5', s.bg.split(' ')[0])}>
          <div>
            <p className={cn('text-xs font-medium uppercase tracking-wider', s.text)}>Decision: {s.label}</p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {result.agentName} requested {PERMISSION_LABELS[result.input.action].toLowerCase()}
              {result.input.amount > 0 ? ` of ${inr(result.input.amount)}` : ''}
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">Evidence behind this decision</p>
            <ol className="flex flex-col gap-1.5">
              {result.rationale.map((r, i) => (
                <li key={r} className="flex gap-2 text-sm text-foreground">
                  <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                  {r}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">Transaction Intent Guard</p>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {result.policy.checks.map((c) => (
                <li key={c.rule} className="flex items-start gap-2 rounded-md bg-card/80 px-2.5 py-2 text-xs">
                  {c.passed ? (
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-allow" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 size-3.5 shrink-0 text-block" aria-hidden="true" />
                  )}
                  <span>
                    <span className="font-medium">{c.rule}</span>
                    <span className="ml-1 rounded bg-muted px-1 py-px font-mono text-[10px] uppercase text-muted-foreground">{c.severity}</span>
                    <span className="block text-muted-foreground">{c.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[result.identity, result.behaviour, result.risk, result.consensus].map((r, i) => (
          <AgentCard key={r.agent} report={r} index={i} />
        ))}
      </div>
    </div>
  )
}
