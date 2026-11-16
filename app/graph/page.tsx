import type { Metadata } from 'next'
import { PageHeader } from '@/components/feluda/primitives'
import { RelationshipGraph } from '@/components/feluda/relationship-graph'

export const metadata: Metadata = { title: 'Relationship Graph — Feluda AI' }

export default function GraphPage() {
  return (
    <>
      <PageHeader
        eyebrow="Feature 06"
        title="Fraud Relationship Graph"
        description="Accounts that share devices or IP addresses with known mule accounts inherit graph risk. The Risk Intelligence agent uses these 1- and 2-hop links as evidence."
      />
      <RelationshipGraph />
    </>
  )
}
