import { AGENT_REGISTRY, GRAPH_NODES, REGIONS } from './data'
import { extractFeatures, findAgent, runPipeline, scoreFraudProbability } from './engine'
import type { Permission, SessionInput } from './types'

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type FraudType = 'none' | 'compromised' | 'impersonation' | 'permission_abuse' | 'low_and_slow'

export interface LabeledSession {
  input: SessionInput
  isFraud: boolean
  fraudType: FraudType
}

const ACTIVE_AGENTS = AGENT_REGISTRY.filter((a) => a.status === 'active')
const SAFE_ACCOUNTS = GRAPH_NODES.filter((n) => n.kind === 'account' && !n.flagged && !n.id.startsWith('ACC-NEW'))
const RISKY_ACCOUNTS = GRAPH_NODES.filter((n) => n.kind === 'account' && (n.flagged || n.id.startsWith('ACC-NEW')))
const ALL_ACTIONS: Permission[] = ['read_balance', 'bill_payment', 'transfer_internal', 'transfer_external', 'add_beneficiary', 'update_profile']

export function generateDataset(n = 2000, seed = 2026): LabeledSession[] {
  const rand = mulberry32(seed)
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
  const chance = (p: number) => rand() < p
  const data: LabeledSession[] = []

  for (let i = 0; i < n; i++) {
    const agent = pick(ACTIVE_AGENTS)
    const [startH, endH] = agent.baseline.activeHours
    const isFraud = chance(0.1)
    const fraudType: FraudType = isFraud
      ? pick<FraudType>(['compromised', 'compromised', 'impersonation', 'permission_abuse', 'low_and_slow'])
      : 'none'

    const legitAction = pick(agent.permissions)
    const base: SessionInput = {
      agentId: agent.id,
      presentedFingerprint: agent.credentialFingerprint,
      action: legitAction,
      amount: legitAction.startsWith('read') ? 0 : Math.round(agent.maxAmount * (0.02 + rand() * 0.55)),
      beneficiaryId: pick(SAFE_ACCOUNTS).id,
      beneficiaryIsNew: chance(0.08),
      beneficiaryAccountAgeDays: chance(0.04) ? Math.floor(rand() * 30) : 60 + Math.floor(rand() * 3000),
      requestsPerMinute: Math.max(1, Math.round(agent.baseline.requestsPerMinute * (0.5 + rand() * 1.3))),
      sessionMinutes: 1 + Math.floor(rand() * 15),
      hourOfDay: chance(0.06) ? Math.floor(rand() * 24) : startH + Math.floor(rand() * (endH - startH + 1)),
      region: chance(0.05) ? pick(REGIONS) : agent.baseline.homeRegion,
      deviceChanged: chance(0.07),
      failedAuthAttempts: chance(0.05) ? 1 : 0,
    }

    if (fraudType === 'compromised') {
      base.action = agent.permissions.includes('transfer_external') ? 'transfer_external' : 'transfer_internal'
      base.amount = Math.round(agent.maxAmount * (0.5 + rand() * 0.6))
      base.beneficiaryId = pick(RISKY_ACCOUNTS).id
      base.beneficiaryIsNew = chance(0.85)
      base.beneficiaryAccountAgeDays = Math.floor(rand() * 20)
      base.requestsPerMinute = Math.round(agent.baseline.requestsPerMinute * (1.5 + rand() * 8))
      base.hourOfDay = chance(0.6) ? Math.floor(rand() * 6) : base.hourOfDay
      base.region = chance(0.55) ? pick(REGIONS) : base.region
      base.deviceChanged = chance(0.6)
      base.sessionMinutes = 1 + Math.floor(rand() * 3)
    } else if (fraudType === 'impersonation') {
      base.presentedFingerprint = `fp:${Math.floor(rand() * 0xffff).toString(16)}-spoof`
      base.action = pick(ALL_ACTIONS)
      base.failedAuthAttempts = Math.floor(rand() * 4)
      base.deviceChanged = chance(0.8)
      base.beneficiaryId = chance(0.6) ? pick(RISKY_ACCOUNTS).id : base.beneficiaryId
    } else if (fraudType === 'permission_abuse') {
      const forbidden = ALL_ACTIONS.filter((a) => !agent.permissions.includes(a))
      base.action = forbidden.length ? pick(forbidden) : 'update_profile'
      base.amount = Math.round(agent.maxAmount * rand() * 0.8)
    } else if (fraudType === 'low_and_slow') {
      base.action = agent.permissions.includes('transfer_external') ? 'transfer_external' : 'transfer_internal'
      base.amount = Math.round(agent.maxAmount * (0.2 + rand() * 0.4))
      base.beneficiaryId = chance(0.5) ? pick(RISKY_ACCOUNTS).id : base.beneficiaryId
      base.beneficiaryIsNew = chance(0.7)
      base.beneficiaryAccountAgeDays = chance(0.6) ? Math.floor(rand() * 30) : 200
    }

    data.push({ input: base, isFraud, fraudType })
  }
  return data
}

function rulesOnlyScore(input: SessionInput) {
  const agent = findAgent(input.agentId)
  const limit = agent?.maxAmount || 10000
  const rules = [
    input.amount > limit * 0.8,
    input.beneficiaryIsNew && input.beneficiaryAccountAgeDays < 30,
    input.requestsPerMinute > 3 * (agent?.baseline.requestsPerMinute ?? 5),
    !!agent && input.region !== agent.baseline.homeRegion,
    input.failedAuthAttempts >= 2,
  ]
  return rules.filter(Boolean).length / rules.length
}

interface Scored {
  score: number
  flagged: boolean
  label: boolean
}

function metrics(rows: Scored[]) {
  let tp = 0, fp = 0, fn = 0, tn = 0
  for (const r of rows) {
    if (r.flagged && r.label) tp++
    else if (r.flagged && !r.label) fp++
    else if (!r.flagged && r.label) fn++
    else tn++
  }
  const precision = tp + fp ? tp / (tp + fp) : 0
  const recall = tp + fn ? tp / (tp + fn) : 0
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
  const fpr = fp + tn ? fp / (fp + tn) : 0

  const sorted = [...rows].sort((a, b) => b.score - a.score)
  const positives = rows.filter((r) => r.label).length
  let cumTp = 0
  let ap = 0
  const curve: Array<{ recall: number; precision: number }> = []
  sorted.forEach((r, i) => {
    if (r.label) {
      cumTp++
      ap += cumTp / (i + 1)
    }
    if (i % 20 === 0 || i === sorted.length - 1) {
      curve.push({ recall: positives ? cumTp / positives : 0, precision: cumTp / (i + 1) })
    }
  })
  return { tp, fp, fn, tn, precision, recall, f1, fpr, prAuc: positives ? ap / positives : 0, curve }
}

function quantile(values: number[], q: number) {
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]
}

export function runEvaluation(n = 2000, seed = 2026) {
  const dataset = generateDataset(n, seed)
  const rules: Scored[] = []
  const ml: Scored[] = []
  const hybrid: Scored[] = []
  const full: Scored[] = []
  const latencies: number[] = []
  const decisions = { ALLOW: 0, STEP_UP: 0, HOLD: 0, BLOCK: 0 }
  const calibrationBins = Array.from({ length: 10 }, () => ({ predicted: 0, observed: 0, count: 0 }))
  const byType: Record<string, { total: number; caughtRules: number; caughtFull: number }> = {}

  const ts = '2026-11-16T00:00:00.000Z'
  dataset.forEach((row, i) => {
    const agent = findAgent(row.input.agentId)
    const r = rulesOnlyScore(row.input)
    const p = scoreFraudProbability(extractFeatures(row.input, agent))
    const result = runPipeline(row.input, ts, `EVAL-${i}`)
    latencies.push(result.totalLatencyMs)
    decisions[result.decision]++

    const fullScore = result.policy.hardFail ? 1 : 1 - result.consensus.trustScore / 100
    const fullFlagged = result.decision === 'BLOCK' || result.decision === 'HOLD'

    rules.push({ score: r, flagged: r >= 0.4, label: row.isFraud })
    ml.push({ score: p, flagged: p >= 0.5, label: row.isFraud })
    hybrid.push({ score: Math.max(r, p), flagged: Math.max(r, p) >= 0.5, label: row.isFraud })
    full.push({ score: fullScore, flagged: fullFlagged, label: row.isFraud })

    const bin = calibrationBins[Math.min(9, Math.floor(p * 10))]
    bin.predicted += p
    bin.observed += row.isFraud ? 1 : 0
    bin.count++

    if (row.isFraud) {
      byType[row.fraudType] ??= { total: 0, caughtRules: 0, caughtFull: 0 }
      byType[row.fraudType].total++
      if (r >= 0.4) byType[row.fraudType].caughtRules++
      if (fullFlagged) byType[row.fraudType].caughtFull++
    }
  })

  const experiments = [
    { key: 'rules', name: 'Rules only', ...metrics(rules) },
    { key: 'ml', name: 'ML only', ...metrics(ml) },
    { key: 'hybrid', name: 'ML + Rules', ...metrics(hybrid) },
    { key: 'full', name: 'Multi-Agent + ML + Rules + Policy', ...metrics(full) },
  ]

  return {
    n,
    seed,
    fraudCount: dataset.filter((d) => d.isFraud).length,
    experiments,
    latency: { p50: quantile(latencies, 0.5), p95: quantile(latencies, 0.95) },
    decisions,
    humanReviewRate: decisions.HOLD / n,
    stepUpRate: decisions.STEP_UP / n,
    calibration: calibrationBins
      .map((b, i) => ({
        bin: `${i * 10}–${i * 10 + 10}%`,
        predicted: b.count ? b.predicted / b.count : null,
        observed: b.count ? b.observed / b.count : null,
        count: b.count,
      }))
      .filter((b) => b.count > 0),
    byType: Object.entries(byType).map(([type, v]) => ({ type, ...v })),
  }
}

export type EvaluationReport = ReturnType<typeof runEvaluation>
