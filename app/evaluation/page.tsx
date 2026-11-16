import type { Metadata } from 'next'
import { EvaluationLab } from '@/components/feluda/evaluation-lab'
import { PageHeader } from '@/components/feluda/primitives'

export const metadata: Metadata = { title: 'Evaluation Lab — Feluda AI' }

export default function EvaluationPage() {
  return (
    <>
      <PageHeader
        eyebrow="Feature 07"
        title="Self-Evaluation Engine"
        description="Precision, recall, F1, PR-AUC, false-positive rate, latency, human-review rate and calibration — measured, not claimed."
      />
      <EvaluationLab />
    </>
  )
}
