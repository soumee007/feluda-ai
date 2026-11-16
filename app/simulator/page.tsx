import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/feluda/primitives'
import { Simulator } from '@/components/feluda/simulator'

export const metadata: Metadata = { title: 'Session Simulator — Feluda AI' }

export default function SimulatorPage() {
  return (
    <>
      <PageHeader
        eyebrow="Offline banking simulator"
        title="Session Simulator"
        description="Run a simulated agent session through Identity, Behaviour, Risk Intelligence, Consensus and the Transaction Intent Guard. All decisions are computed locally — no paid APIs."
      />
      <Suspense>
        <Simulator />
      </Suspense>
    </>
  )
}
