'use client'

import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { runEvaluation } from '@/lib/feluda/evaluation'
import { cn } from '@/lib/utils'
import { Panel, Stat } from './primitives'

const TYPE_LABELS: Record<string, string> = {
  compromised: 'Compromised credential',
  impersonation: 'Agent impersonation',
  permission_abuse: 'Permission abuse',
  low_and_slow: 'Low-and-slow drift',
}

const fmtMs = (v: number) => (v < 0.1 ? '<0.1 ms' : `${v.toFixed(2)} ms`)
const pct = (v: number) => `${(v * 100).toFixed(1)}%`

export function EvaluationLab() {
  const [seed, setSeed] = useState(2026)
  const report = useMemo(() => runEvaluation(2000, seed), [seed])
  const best = report.experiments[report.experiments.length - 1]

  const chartData = report.experiments.map((e) => ({
    name: e.name.replace('Multi-Agent + ML + Rules + Policy', 'Full system'),
    Precision: +e.precision.toFixed(3),
    Recall: +e.recall.toFixed(3),
    F1: +e.f1.toFixed(3),
    'PR-AUC': +e.prAuc.toFixed(3),
  }))
  const calibration = report.calibration.map((b) => ({
    bin: b.bin,
    Predicted: b.predicted !== null ? +b.predicted.toFixed(3) : null,
    Observed: b.observed !== null ? +b.observed.toFixed(3) : null,
  }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-xl border border-stepup/30 bg-stepup-soft p-4 text-sm md:flex-row md:items-center md:justify-between">
        <p className="text-pretty">
          <span className="font-semibold">Synthetic benchmark.</span> These metrics are computed live in your browser on {report.n.toLocaleString()}{' '}
          generated sessions ({report.fraudCount} fraudulent, seed {seed}). They are reproducible but are not real banking performance.
        </p>
        <Button variant="outline" size="sm" onClick={() => setSeed((s) => s + 1)}>
          <RefreshCw data-icon="inline-start" aria-hidden="true" />
          New seed
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="F1 — full system" value={best.f1.toFixed(3)} hint={`Precision ${best.precision.toFixed(3)} · Recall ${best.recall.toFixed(3)}`} />
        <Stat label="False-positive rate" value={pct(best.fpr)} hint="Legit sessions held or blocked" />
        <Stat label="Decision latency" value={fmtMs(report.latency.p50)} hint={`p50 · p95 ${fmtMs(report.latency.p95)} (in-browser timer)`} />
        <Stat label="Human-review rate" value={pct(report.humanReviewRate)} hint={`Step-up rate ${pct(report.stepUpRate)}`} />
      </div>

      <Panel title="Four-way ablation" description="Rules only vs ML only vs ML + Rules vs the full multi-agent system with policy guard">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
              <YAxis domain={[0, 1]} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
              <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Precision" fill="var(--chart-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Recall" fill="var(--chart-2)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="F1" fill="var(--chart-3)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="PR-AUC" fill="var(--chart-5)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="-mx-5 mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y text-left text-xs text-muted-foreground">
                <th scope="col" className="px-5 py-2 font-medium">Experiment</th>
                {['Precision', 'Recall', 'F1', 'PR-AUC', 'FPR', 'TP', 'FP', 'FN'].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 text-right font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.experiments.map((e) => (
                <tr key={e.key} className={cn('border-b last:border-0', e.key === 'full' && 'bg-accent/50 font-medium')}>
                  <td className="px-5 py-2.5">{e.name}</td>
                  {[e.precision, e.recall, e.f1, e.prAuc].map((v, i) => (
                    <td key={i} className="px-3 py-2.5 text-right font-mono tabular-nums">{v.toFixed(3)}</td>
                  ))}
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{pct(e.fpr)}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{e.tp}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{e.fp}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{e.fn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Detection by attack type" description="Share of fraud sessions held or blocked">
          <ul className="flex flex-col gap-4">
            {report.byType.map((t) => (
              <li key={t.type}>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="font-medium">{TYPE_LABELS[t.type] ?? t.type}</span>
                  <span className="font-mono text-muted-foreground">n={t.total}</span>
                </div>
                {[
                  { label: 'Rules only', v: t.caughtRules / t.total, cls: 'bg-chart-5' },
                  { label: 'Full system', v: t.caughtFull / t.total, cls: 'bg-primary' },
                ].map((row) => (
                  <div key={row.label} className="mb-1 flex items-center gap-2 text-[11px]">
                    <span className="w-20 shrink-0 text-muted-foreground">{row.label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn('h-full rounded-full', row.cls)} style={{ width: `${row.v * 100}%` }} />
                    </div>
                    <span className="w-12 text-right font-mono">{pct(row.v)}</span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground text-pretty">
            Known limitation: low-and-slow drift (small deviations spread over time) is mostly missed by single-session scoring. Cross-session
            sequence modelling is the next planned improvement.
          </p>
        </Panel>

        <Panel title="ML calibration" description="Mean predicted fraud probability vs observed fraud rate per bin">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={calibration} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="bin" tickLine={false} axisLine={false} fontSize={10} stroke="var(--muted-foreground)" />
                <YAxis domain={[0, 1]} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Predicted" stroke="var(--chart-5)" strokeDasharray="4 3" dot={false} />
                <Line type="monotone" dataKey="Observed" stroke="var(--primary)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  )
}
