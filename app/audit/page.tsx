import type { Metadata } from 'next'
import { AuditCenter } from '@/components/feluda/audit-views'
import { PageHeader } from '@/components/feluda/primitives'

export const metadata: Metadata = { title: 'Audit Center — Feluda AI' }

export default function AuditPage() {
  return (
    <>
      <PageHeader
        eyebrow="Audit Agent"
        title="Audit Center"
        description="Every decision is recorded with its trust score, confidence, primary evidence and a hash linking it to the previous record."
      />
      <AuditCenter />
    </>
  )
}
