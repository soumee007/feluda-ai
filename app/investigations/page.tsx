import type { Metadata } from 'next'
import { Investigations } from '@/components/feluda/audit-views'
import { PageHeader } from '@/components/feluda/primitives'

export const metadata: Metadata = { title: 'Investigations — Feluda AI' }

export default function InvestigationsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Human in the loop"
        title="Investigations"
        description="Sessions held for review or challenged with step-up authentication, plus blocked attempts for confirmation."
      />
      <Investigations />
    </>
  )
}
