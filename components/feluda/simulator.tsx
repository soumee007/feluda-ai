'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { SCENARIOS } from '@/lib/feluda/data'
import { runPipeline } from '@/lib/feluda/engine'
import { useAuditLog } from '@/lib/feluda/audit-store'
import type { PipelineResult, SessionInput } from '@/lib/feluda/types'
import { Panel } from './primitives'
import { SessionForm } from './session-form'
import { PipelineResultView } from './pipeline-result'

const PIPELINE_STEPS = ['Identity', 'Behaviour', 'Risk Intelligence', 'Consensus', 'Policy Guard', 'Audit']

export function Simulator() {
  const params = useSearchParams()
  const initial = SCENARIOS.find((s) => s.id === params.get('scenario')) ?? SCENARIOS[0]
  const [scenarioId, setScenarioId] = useState(initial.id)
  const [input, setInput] = useState<SessionInput>(initial.input)
  const [result, setResult] = useState<PipelineResult | null>(null)
  const [runKey, setRunKey] = useState(0)
  const { append } = useAuditLog()

  const selectScenario = (id: string) => {
    const s = SCENARIOS.find((x) => x.id === id)
    if (!s) return
    setScenarioId(id)
    setInput(s.input)
    setResult(null)
  }

  const run = () => {
    const r = runPipeline(input)
    setResult(r)
    setRunKey((k) => k + 1)
    append(r)
  }

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Test scenarios">
        {SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={scenarioId === s.id}
            onClick={() => selectScenario(s.id)}
            className={cn(
              'flex flex-col gap-1 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/40',
              scenarioId === s.id && 'border-primary ring-3 ring-primary/15',
            )}
          >
            <span className="font-mono text-[11px] text-muted-foreground">SCENARIO {String.fromCharCode(65 + i)}</span>
            <span className="text-sm font-semibold">{s.title}</span>
            <span className="text-xs text-muted-foreground text-pretty">{s.subtitle}</span>
          </button>
        ))}
      </div>

      <Panel
        title="Banking session"
        description={
          scenarioId === 'custom'
            ? 'Custom scenario — edit any signal and run the agents.'
            : `${scenario?.expectation} Edit any field to build your own test.`
        }
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => selectScenario(scenarioId === 'custom' ? SCENARIOS[0].id : scenarioId)}>
              <RotateCcw data-icon="inline-start" aria-hidden="true" />
              Reset
            </Button>
            <Button size="sm" onClick={run}>
              <Play data-icon="inline-start" aria-hidden="true" />
              Run agents
            </Button>
          </div>
        }
      >
        <SessionForm
          value={input}
          onChange={(v) => {
            setInput(v)
            setScenarioId('custom')
          }}
        />
      </Panel>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" aria-label="Agent pipeline">
        {PIPELINE_STEPS.map((step, i) => (
          <span key={step} className="flex items-center gap-1.5">
            <span
              key={`${step}-${runKey}`}
              className={cn(
                'rounded-full border px-2.5 py-1',
                result && 'border-primary/30 bg-accent text-accent-foreground animate-in fade-in fill-mode-both duration-300',
              )}
              style={result ? { animationDelay: `${i * 100}ms` } : undefined}
            >
              {step}
            </span>
            {i < PIPELINE_STEPS.length - 1 && <span aria-hidden="true">→</span>}
          </span>
        ))}
      </div>

      <div aria-live="polite">
        {result ? (
          <PipelineResultView key={runKey} result={result} />
        ) : (
          <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
            Choose a scenario or build your own, then press <span className="font-medium text-foreground">Run agents</span>. Every run is
            written to the Audit Center.
          </div>
        )}
      </div>
    </div>
  )
}
