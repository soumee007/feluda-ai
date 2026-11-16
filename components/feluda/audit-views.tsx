'use client'

import { useState } from 'react'
import { useAuditLog } from '@/lib/feluda/audit-store'
import type { Decision } from '@/lib/feluda/types'
import { cn } from '@/lib/utils'
import { AuditTable } from './audit-table'
import { DECISION_STYLES, Panel, Stat } from './primitives'

const FILTERS: Array<Decision | 'ALL'> = ['ALL', 'ALLOW', 'STEP_UP', 'HOLD', 'BLOCK']

export function AuditCenter() {
  const { records } = useAuditLog()
  const [filter, setFilter] = useState<Decision | 'ALL'>('ALL')
  const shown = filter === 'ALL' ? records : records.filter((r) => r.decision === filter)
  const chainIntact = records.every((r, i) => i === records.length - 1 || r.prevHash === records[i + 1].hash)

  return (
    <Panel
      title={`${shown.length} records`}
      description={chainIntact ? 'Hash chain verified — every record links to its predecessor.' : 'Hash chain broken — investigate tampering.'}
      action={
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by decision">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                'rounded-md border px-2 py-1 text-xs',
                filter === f ? 'border-primary bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted',
              )}
            >
              {f === 'ALL' ? 'All' : DECISION_STYLES[f].label}
            </button>
          ))}
        </div>
      }
    >
      <AuditTable records={shown} showHash />
    </Panel>
  )
}

export function Investigations() {
  const { records } = useAuditLog()
  const queue = records.filter((r) => r.decision === 'HOLD' || r.decision === 'STEP_UP')
  const blocked = records.filter((r) => r.decision === 'BLOCK')
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Awaiting analyst review" value={String(records.filter((r) => r.decision === 'HOLD').length)} tone="HOLD" />
        <Stat label="Step-up challenges" value={String(records.filter((r) => r.decision === 'STEP_UP').length)} tone="STEP_UP" />
        <Stat label="Blocked — confirm & report" value={String(blocked.length)} tone="BLOCK" />
      </div>
      <Panel title="Human-review queue" description="Uncertain cases are routed to people instead of being auto-decided.">
        <AuditTable records={queue} empty="No sessions are waiting for review. Run a borderline scenario in the simulator." />
      </Panel>
      <Panel title="Blocked sessions" description="Hard policy failures or very low trust">
        <AuditTable records={blocked} empty="No blocked sessions yet." />
      </Panel>
    </div>
  )
}
