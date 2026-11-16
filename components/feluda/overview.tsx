'use client'

import Link from 'next/link'
import { ArrowRight, Fingerprint, Gauge, GitBranch, Network, Scale, ScrollText, ShieldAlert, ShieldCheck, FlaskConical } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AGENT_REGISTRY, SCENARIOS } from '@/lib/feluda/data'
import { useAuditLog } from '@/lib/feluda/audit-store'
import type { Decision } from '@/lib/feluda/types'
import { AuditTable } from './audit-table'
import { DECISION_STYLES, Panel, Stat } from './primitives'

const ARCHITECTURE = [
  { name: 'Session Simulator', icon: GitBranch, note: 'Banking session events' },
  { name: 'Identity Agent', icon: Fingerprint, note: 'Registry + credential' },
  { name: 'Behaviour Agent', icon: Gauge, note: 'Baseline deviation' },
  { name: 'Risk Intelligence', icon: ShieldAlert, note: 'ML + relationship graph' },
  { name: 'Consensus Agent', icon: Scale, note: 'Trust score + confidence' },
  { name: 'Policy Guard', icon: ShieldCheck, note: 'Mandate + limits' },
  { name: 'Audit Agent', icon: ScrollText, note: 'Hash-chained record' },
]

const FEATURES = [
  'Agent Identity Registry',
  'Behavioural Intelligence',
  'Multi-Agent System',
  'Explainable Trust Score',
  'Transaction Intent Guard',
  'Fraud Relationship Graph',
  'Self-Evaluation Engine',
]

export function Overview() {
  const { records } = useAuditLog()
  const counts = records.reduce(
    (acc, r) => ({ ...acc, [r.decision]: acc[r.decision] + 1 }),
    { ALLOW: 0, STEP_UP: 0, HOLD: 0, BLOCK: 0 } as Record<Decision, number>,
  )
  const chartData = (Object.keys(counts) as Decision[]).map((d) => ({ decision: DECISION_STYLES[d].label, value: counts[d], fill: DECISION_STYLES[d].color }))
  const avgTrust = records.length ? records.reduce((a, r) => a + r.trustScore, 0) / records.length : 0
  const activeAgents = AGENT_REGISTRY.filter((a) => a.status === 'active').length

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Sessions analysed" value={String(records.length)} hint="Seeded demo log + your runs" />
        <Stat label="Blocked" value={String(counts.BLOCK)} hint="Hard policy or low trust" tone="BLOCK" />
        <Stat label="Human review queue" value={String(counts.HOLD + counts.STEP_UP)} hint="Hold + step-up" tone="HOLD" />
        <Stat label="Registered agents" value={`${activeAgents}/${AGENT_REGISTRY.length}`} hint={`Average trust ${avgTrust.toFixed(1)}`} />
      </div>

      <Panel title="Decision architecture" description="Identity is verified separately from behaviour — a valid credential alone never earns trust.">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {ARCHITECTURE.map(({ name, icon: Icon, note }, i) => (
            <li key={name} className="relative flex flex-col gap-2 rounded-lg border bg-background p-3">
              <div className="flex items-center justify-between">
                <span className="flex size-7 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <p className="text-xs font-semibold leading-tight">{name}</p>
              <p className="text-[11px] leading-snug text-muted-foreground">{note}</p>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Outcomes:</span>
          {(['ALLOW', 'STEP_UP', 'HOLD', 'BLOCK'] as Decision[]).map((d) => (
            <span key={d} className={`rounded-full px-2 py-0.5 font-medium ${DECISION_STYLES[d].bg}`}>
              {DECISION_STYLES[d].label}
            </span>
          ))}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Decision mix" description="Across the current audit log" className="lg:col-span-1">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="decision" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <Bar dataKey="value" name="Sessions" radius={[6, 6, 0, 0]}>
                  {chartData.map((d) => (
                    <Cell key={d.decision} fill={d.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Try a test scenario" description="Judges can run these or build their own" className="lg:col-span-2">
          <ul className="flex flex-col divide-y">
            {SCENARIOS.map((s, i) => (
              <li key={s.id}>
                <Link href={`/simulator?scenario=${s.id}`} className="group flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium">
                      <span className="mr-2 font-mono text-xs text-muted-foreground">{String.fromCharCode(65 + i)}</span>
                      {s.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{s.subtitle}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {FEATURES.map((f) => (
              <span key={f} className="rounded-md border bg-background px-2 py-1 text-[11px] text-muted-foreground">
                {f}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      <Panel
        title="Recent decisions"
        action={
          <div className="flex gap-3 text-xs">
            <Link href="/graph" className="flex items-center gap-1 text-primary hover:underline">
              <Network className="size-3.5" aria-hidden="true" /> Graph
            </Link>
            <Link href="/evaluation" className="flex items-center gap-1 text-primary hover:underline">
              <FlaskConical className="size-3.5" aria-hidden="true" /> Evaluation
            </Link>
            <Link href="/audit" className="flex items-center gap-1 text-primary hover:underline">
              <ScrollText className="size-3.5" aria-hidden="true" /> Full audit
            </Link>
          </div>
        }
      >
        <AuditTable records={records.slice(0, 6)} />
      </Panel>
    </div>
  )
}
