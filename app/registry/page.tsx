import type { Metadata } from 'next'
import { AGENT_REGISTRY, ALL_PERMISSIONS, PERMISSION_LABELS } from '@/lib/feluda/data'
import { PageHeader, Panel, StatusPill, inr } from '@/components/feluda/primitives'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Agent Registry — Feluda AI' }

export default function RegistryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Feature 01"
        title="Agent Identity Registry"
        description="Every AI agent acting on a customer's behalf must be registered with a credential fingerprint, an explicit permission mandate, an amount limit and a behavioural baseline."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {AGENT_REGISTRY.map((a) => (
          <Panel
            key={a.id}
            title={a.name}
            description={`${a.vendor} · owner ${a.owner}`}
            action={<StatusPill status={a.status} />}
          >
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Agent ID</dt>
                <dd className="font-mono font-medium">{a.id}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Risk tier</dt>
                <dd className="font-medium capitalize">{a.riskTier}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Credential fingerprint</dt>
                <dd className="truncate font-mono font-medium">{a.credentialFingerprint}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amount limit</dt>
                <dd className="font-mono font-medium">{inr(a.maxAmount)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Registered</dt>
                <dd className="font-mono font-medium">{a.registeredAt.slice(0, 10)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Behavioural baseline</dt>
                <dd className="font-medium">
                  {a.baseline.requestsPerMinute} req/min · {a.baseline.activeHours[0]}:00–{a.baseline.activeHours[1]}:00 ·{' '}
                  {a.baseline.homeRegion}
                </dd>
              </div>
            </dl>
            <div className="mt-4">
              <p className="mb-2 text-xs text-muted-foreground">Permission mandate</p>
              <ul className="flex flex-wrap gap-1.5">
                {ALL_PERMISSIONS.map((p) => {
                  const granted = a.permissions.includes(p)
                  return (
                    <li
                      key={p}
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[11px]',
                        granted ? 'border-primary/30 bg-accent text-accent-foreground' : 'text-muted-foreground line-through opacity-60',
                      )}
                    >
                      <span className="sr-only">{granted ? 'Granted: ' : 'Not granted: '}</span>
                      {PERMISSION_LABELS[p]}
                    </li>
                  )
                })}
              </ul>
            </div>
          </Panel>
        ))}
      </div>
    </>
  )
}
