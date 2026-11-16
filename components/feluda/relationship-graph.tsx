'use client'

import { useState } from 'react'
import { GRAPH_EDGES, GRAPH_NODES, type GraphNodeKind } from '@/lib/feluda/data'
import { graphRisk } from '@/lib/feluda/engine'
import { cn } from '@/lib/utils'
import { Panel } from './primitives'

const KIND_STYLE: Record<GraphNodeKind, { label: string; fill: string }> = {
  agent: { label: 'AI agent', fill: 'var(--primary)' },
  account: { label: 'Account', fill: 'var(--chart-5)' },
  device: { label: 'Device', fill: 'var(--stepup)' },
  ip: { label: 'IP address', fill: 'var(--chart-3)' },
}

export function RelationshipGraph() {
  const [selected, setSelected] = useState('ACC-NEW-913')
  const node = GRAPH_NODES.find((n) => n.id === selected)!
  const neighbours = new Set(
    GRAPH_EDGES.flatMap((e) => (e.source === selected ? [e.target] : e.target === selected ? [e.source] : [])),
  )
  const risk = node.kind === 'account' ? graphRisk(node.id) : null
  const pos = (id: string) => GRAPH_NODES.find((n) => n.id === id)!

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Panel title="Entity graph" description="Select a node to inspect its connections. Red rings mark watch-listed entities.">
        <svg viewBox="0 0 100 92" className="w-full" role="group" aria-label="Fraud relationship graph">
          {GRAPH_EDGES.map((e) => {
            const a = pos(e.source)
            const b = pos(e.target)
            const active = e.source === selected || e.target === selected
            return (
              <g key={`${e.source}-${e.target}`}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={active ? 'var(--primary)' : 'var(--border)'}
                  strokeWidth={active ? 0.5 : 0.35}
                  strokeDasharray={e.label === 'attempted' ? '1.2 0.8' : undefined}
                />
                {active && (
                  <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 0.8} fontSize="1.8" textAnchor="middle" fill="var(--muted-foreground)">
                    {e.label}
                  </text>
                )}
              </g>
            )
          })}
          {GRAPH_NODES.map((n) => {
            const isSel = n.id === selected
            const dim = !isSel && !neighbours.has(n.id)
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-label={`${n.label}, ${KIND_STYLE[n.kind].label}${n.flagged ? ', flagged' : ''}`}
                aria-pressed={isSel}
                onClick={() => setSelected(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelected(n.id)
                  }
                }}
                className="cursor-pointer outline-none"
                opacity={dim ? 0.45 : 1}
              >
                {n.flagged && <circle cx={n.x} cy={n.y} r={4.2} fill="none" stroke="var(--block)" strokeWidth={0.5} />}
                <circle cx={n.x} cy={n.y} r={isSel ? 3.4 : 2.8} fill={KIND_STYLE[n.kind].fill} stroke="var(--card)" strokeWidth={0.6} />
                <text x={n.x} y={n.y + 6.4} fontSize="2.2" textAnchor="middle" fill="var(--foreground)" fontWeight={isSel ? 600 : 400}>
                  {n.label}
                </text>
              </g>
            )
          })}
        </svg>
        <ul className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
          {Object.entries(KIND_STYLE).map(([k, v]) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: v.fill }} aria-hidden="true" />
              {v.label}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full border-2 border-block" aria-hidden="true" />
            Watch-listed
          </li>
        </ul>
      </Panel>

      <Panel title={node.label} description={`${KIND_STYLE[node.kind].label} · ${node.id}`}>
        <p className="text-sm">{node.note}</p>
        {risk && (
          <div className={cn('mt-4 rounded-lg p-3', risk.score > 0.3 ? 'bg-block-soft' : 'bg-allow-soft')}>
            <p className="text-xs text-muted-foreground">Graph risk contribution</p>
            <p className={cn('font-mono text-2xl font-semibold', risk.score > 0.3 ? 'text-block' : 'text-allow')}>
              {(risk.score * 100).toFixed(0)}%
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{risk.reason}</p>
          </div>
        )}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold">Connections ({neighbours.size})</p>
          <ul className="flex flex-col gap-1.5">
            {[...neighbours].map((id) => {
              const n = pos(id)
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setSelected(id)}
                    className="flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                  >
                    <span>{n.label}</span>
                    {n.flagged && <span className="text-block">flagged</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </Panel>
    </div>
  )
}
