'use client'

import { PERMISSION_LABELS } from '@/lib/feluda/data'
import type { AuditRecord } from '@/lib/feluda/types'
import { cn } from '@/lib/utils'
import { DecisionBadge, formatTime, inr, scoreTone } from './primitives'

export function AuditTable({ records, showHash = false, empty }: { records: AuditRecord[]; showHash?: boolean; empty?: string }) {
  if (records.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{empty ?? 'No records.'}</p>
  }
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th scope="col" className="px-5 py-2 font-medium">Time</th>
            <th scope="col" className="px-3 py-2 font-medium">Agent</th>
            <th scope="col" className="px-3 py-2 font-medium">Action</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Trust</th>
            <th scope="col" className="px-3 py-2 font-medium">Decision</th>
            <th scope="col" className="px-3 py-2 font-medium">Primary evidence</th>
            {showHash && <th scope="col" className="px-5 py-2 font-medium">Hash chain</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id} className="border-b last:border-0 hover:bg-muted/40">
              <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-muted-foreground">
                {formatTime(r.timestamp)}
                <span className="block text-[10px]">{r.sessionId}</span>
              </td>
              <td className="px-3 py-3">
                <span className="font-medium">{r.agentName}</span>
                <span className="block font-mono text-[11px] text-muted-foreground">{r.agentId}</span>
              </td>
              <td className="px-3 py-3 text-xs">{PERMISSION_LABELS[r.action]}</td>
              <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">{r.amount ? inr(r.amount) : '—'}</td>
              <td className={cn('px-3 py-3 text-right font-mono font-semibold tabular-nums', scoreTone(r.trustScore))}>
                {Math.round(r.trustScore)}
              </td>
              <td className="px-3 py-3">
                <DecisionBadge decision={r.decision} />
              </td>
              <td className="max-w-xs px-3 py-3 text-xs text-muted-foreground">
                <span className="line-clamp-2">{r.topReason}</span>
              </td>
              {showHash && (
                <td className="whitespace-nowrap px-5 py-3 font-mono text-[11px] text-muted-foreground">
                  <span className="text-foreground">{r.hash}</span>
                  <span className="block">← {r.prevHash}</span>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
