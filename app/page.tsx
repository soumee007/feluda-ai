import Link from 'next/link'
import { Play } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Overview } from '@/components/feluda/overview'
import { PageHeader } from '@/components/feluda/primitives'

export default function HomePage() {
  return (
    <>
      <PageHeader
        eyebrow="Know Your Agent"
        title="Trust every action. Secure every transaction."
        description="Feluda AI verifies AI-agent identity, detects suspicious behaviour, checks transaction permissions and produces auditable, explainable security decisions."
        actions={
          <Link href="/simulator" className={buttonVariants({ size: 'lg' })}>
            <Play data-icon="inline-start" aria-hidden="true" />
            Run a scenario
          </Link>
        }
      />
      <Overview />
    </>
  )
}
