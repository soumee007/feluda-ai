import { AGENT_REGISTRY, GRAPH_EDGES, GRAPH_NODES, PERMISSION_LABELS } from './data'
import type {
  AgentReport,
  AuditRecord,
  Decision,
  Finding,
  PipelineResult,
  PolicyCheck,
  RegisteredAgent,
  SessionInput,
} from './types'

const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v))
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))

export const TRUST_WEIGHTS = { identity: 0.3, behaviour: 0.3, risk: 0.4 }
export const DECISION_BANDS = { allow: 75, stepUp: 55, hold: 35 }

export const RISK_MODEL = {
  intercept: -4,
  weights: {
    amountRatio: 2.2,
    newBeneficiary: 1.1,
    youngBeneficiary: 1.4,
    velocity: 0.6,
    geoMismatch: 1.3,
    deviceChanged: 0.9,
    failedAuth: 0.7,
    offHours: 0.9,
    graphRisk: 2.0,
  },
}

export function findAgent(id: string, registry: RegisteredAgent[] = AGENT_REGISTRY) {
  return registry.find((a) => a.id === id)
}

function isOffHours(agent: RegisteredAgent | undefined, hour: number) {
  const [start, end] = agent?.baseline.activeHours ?? [9, 18]
  return hour < start || hour > end
}

export function graphRisk(beneficiaryId: string) {
  const node = GRAPH_NODES.find((n) => n.id === beneficiaryId)
  if (!node) return { score: 0, reason: 'Beneficiary not present in relationship graph' }
  if (node.flagged) return { score: 1, reason: `${node.label} is on the fraud watchlist` }
  const flaggedNeighbours = GRAPH_EDGES.filter((e) => e.source === beneficiaryId || e.target === beneficiaryId)
    .map((e) => (e.source === beneficiaryId ? e.target : e.source))
    .map((id) => GRAPH_NODES.find((n) => n.id === id))
    .filter((n) => n?.flagged)
  if (flaggedNeighbours.length > 0) {
    return {
      score: 0.5,
      reason: `${node.label} shares ${flaggedNeighbours.map((n) => n!.label).join(', ')} with flagged entities`,
    }
  }
  return { score: 0, reason: `${node.label} has no links to flagged entities` }
}

export function identityAgent(input: SessionInput, agent: RegisteredAgent | undefined): AgentReport {
  const t0 = now()
  const findings: Finding[] = []
  let score: number

  if (!agent) {
    score = 0
    findings.push({ label: 'Not registered', impact: 'critical', detail: `${input.agentId} is not in the agent registry` })
  } else if (agent.status === 'revoked') {
    score = 5
    findings.push({ label: 'Credential revoked', impact: 'critical', detail: `${agent.name} was revoked by its owner` })
  } else if (agent.status === 'suspended') {
    score = 20
    findings.push({ label: 'Agent suspended', impact: 'critical', detail: `${agent.name} is suspended pending review` })
  } else if (agent.credentialFingerprint !== input.presentedFingerprint) {
    score = 10
    findings.push({
      label: 'Fingerprint mismatch',
      impact: 'critical',
      detail: `Presented ${input.presentedFingerprint}, expected ${agent.credentialFingerprint}`,
    })
  } else {
    score = 95
    findings.push({ label: 'Credential verified', impact: 'positive', detail: `Fingerprint matches ${agent.name}` })
    findings.push({ label: 'Status active', impact: 'positive', detail: `Owned by ${agent.owner} (${agent.vendor})` })
  }

  if (input.failedAuthAttempts > 0) {
    score -= input.failedAuthAttempts * 10
    findings.push({
      label: 'Failed authentications',
      impact: 'negative',
      detail: `${input.failedAuthAttempts} failed attempt(s) before this session`,
    })
  }

  score = clamp(score)
  return {
    agent: 'Identity',
    score,
    summary: score >= 70 ? 'Identity verified' : score >= 30 ? 'Identity uncertain' : 'Identity not trusted',
    findings,
    latencyMs: now() - t0,
  }
}

export function behaviourAgent(input: SessionInput, agent: RegisteredAgent | undefined): AgentReport {
  const t0 = now()
  const findings: Finding[] = []
  let score = 100
  const baselineRpm = agent?.baseline.requestsPerMinute ?? 5
  const velocity = input.requestsPerMinute / baselineRpm

  if (velocity > 2) {
    const penalty = Math.min(40, (velocity - 1) * 10)
    score -= penalty
    findings.push({
      label: 'Request velocity spike',
      impact: 'negative',
      detail: `${input.requestsPerMinute} req/min vs baseline ${baselineRpm} (${round(velocity)}x)`,
    })
  } else {
    findings.push({ label: 'Normal velocity', impact: 'positive', detail: `${input.requestsPerMinute} req/min within baseline` })
  }

  if (isOffHours(agent, input.hourOfDay)) {
    score -= 20
    const [s, e] = agent?.baseline.activeHours ?? [9, 18]
    findings.push({ label: 'Off-hours activity', impact: 'negative', detail: `Active at ${input.hourOfDay}:00, usual window ${s}:00–${e}:00` })
  }

  if (agent && input.region !== agent.baseline.homeRegion) {
    score -= 20
    findings.push({ label: 'Geo mismatch', impact: 'negative', detail: `Session from ${input.region}, home region ${agent.baseline.homeRegion}` })
  }

  if (input.deviceChanged) {
    score -= 15
    findings.push({ label: 'New device fingerprint', impact: 'negative', detail: 'Runtime environment differs from last session' })
  }

  if (agent && input.sessionMinutes <= 1 && input.amount > agent.maxAmount * 0.5) {
    score -= 10
    findings.push({ label: 'Rushed high-value session', impact: 'negative', detail: 'High-value action within the first minute' })
  }

  score = clamp(score)
  return {
    agent: 'Behaviour',
    score,
    summary: score >= 70 ? 'Behaviour consistent with baseline' : score >= 40 ? 'Behaviour partially anomalous' : 'Behaviour highly anomalous',
    findings,
    latencyMs: now() - t0,
  }
}

export function extractFeatures(input: SessionInput, agent: RegisteredAgent | undefined) {
  const limit = agent?.maxAmount || 10000
  return {
    amountRatio: Math.min(input.amount / limit, 2),
    newBeneficiary: input.beneficiaryIsNew ? 1 : 0,
    youngBeneficiary: input.beneficiaryAccountAgeDays < 30 ? 1 : 0,
    velocity: Math.min(input.requestsPerMinute / (agent?.baseline.requestsPerMinute ?? 5), 5),
    geoMismatch: agent && input.region !== agent.baseline.homeRegion ? 1 : 0,
    deviceChanged: input.deviceChanged ? 1 : 0,
    failedAuth: Math.min(input.failedAuthAttempts, 4),
    offHours: isOffHours(agent, input.hourOfDay) ? 1 : 0,
    graphRisk: graphRisk(input.beneficiaryId).score,
  }
}

export function scoreFraudProbability(features: ReturnType<typeof extractFeatures>) {
  let z = RISK_MODEL.intercept
  for (const [k, w] of Object.entries(RISK_MODEL.weights)) {
    z += w * features[k as keyof typeof features]
  }
  return sigmoid(z)
}

export function riskAgent(input: SessionInput, agent: RegisteredAgent | undefined) {
  const t0 = now()
  const features = extractFeatures(input, agent)
  const fraudProbability = scoreFraudProbability(features)
  const g = graphRisk(input.beneficiaryId)

  const contributions = Object.entries(RISK_MODEL.weights)
    .map(([k, w]) => ({ k, c: w * features[k as keyof typeof features] }))
    .filter((x) => x.c > 0)
    .sort((a, b) => b.c - a.c)

  const featureNames: Record<string, string> = {
    amountRatio: 'Amount vs mandate limit',
    newBeneficiary: 'New beneficiary',
    youngBeneficiary: 'Beneficiary account < 30 days',
    velocity: 'Request velocity',
    geoMismatch: 'Geo mismatch',
    deviceChanged: 'Device change',
    failedAuth: 'Failed authentications',
    offHours: 'Off-hours activity',
    graphRisk: 'Graph proximity to fraud',
  }

  const findings: Finding[] = contributions.slice(0, 4).map(({ k, c }) => ({
    label: featureNames[k],
    impact: c > 1.5 ? 'critical' : 'negative',
    detail: `+${round(c, 2)} log-odds`,
  }))
  findings.push({ label: 'Relationship graph', impact: g.score > 0 ? 'negative' : 'positive', detail: g.reason })

  const score = clamp(100 * (1 - fraudProbability))
  return {
    agent: 'Risk Intelligence' as const,
    score,
    summary: `Fraud probability ${round(fraudProbability * 100)}%`,
    findings,
    latencyMs: now() - t0,
    fraudProbability,
    features,
  }
}

export function consensusAgent(identity: AgentReport, behaviour: AgentReport, risk: AgentReport) {
  const t0 = now()
  let trust =
    TRUST_WEIGHTS.identity * identity.score + TRUST_WEIGHTS.behaviour * behaviour.score + TRUST_WEIGHTS.risk * risk.score
  const findings: Finding[] = []

  if (identity.score < 30) {
    trust = Math.min(trust, identity.score + 10)
    findings.push({ label: 'Identity veto', impact: 'critical', detail: 'Untrusted identity caps the trust score' })
  }

  const scores = [identity.score, behaviour.score, risk.score]
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length
  const std = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length)
  const bandDistance = Math.min(
    ...[DECISION_BANDS.allow, DECISION_BANDS.stepUp, DECISION_BANDS.hold].map((b) => Math.abs(trust - b)),
  )
  const confidence = clamp(96 - std * 0.6 - (bandDistance < 5 ? 12 : 0), 40, 99)

  findings.push({
    label: std > 30 ? 'Agents disagree' : 'Agents agree',
    impact: std > 30 ? 'negative' : 'positive',
    detail: `Identity ${round(identity.score, 0)} · Behaviour ${round(behaviour.score, 0)} · Risk ${round(risk.score, 0)} (σ ${round(std)})`,
  })

  return {
    agent: 'Consensus' as const,
    score: round(trust),
    trustScore: round(trust),
    confidence: round(confidence),
    summary: `Trust ${round(trust, 0)}/100 at ${round(confidence, 0)}% confidence`,
    findings,
    latencyMs: now() - t0,
  }
}

export function policyGuard(input: SessionInput, agent: RegisteredAgent | undefined, identityScore: number) {
  const g = graphRisk(input.beneficiaryId)
  const checks: PolicyCheck[] = [
    {
      rule: 'Identity verified',
      passed: identityScore >= 50,
      severity: 'hard',
      detail: identityScore >= 50 ? 'Identity agent cleared the credential' : 'Identity could not be verified',
    },
    {
      rule: 'Action permitted by mandate',
      passed: !!agent && agent.permissions.includes(input.action),
      severity: 'hard',
      detail: agent?.permissions.includes(input.action)
        ? `${PERMISSION_LABELS[input.action]} is in the mandate`
        : `${PERMISSION_LABELS[input.action]} is not granted to this agent`,
    },
    {
      rule: 'Amount within limit',
      passed: !!agent && input.amount <= agent.maxAmount,
      severity: 'soft',
      detail: agent ? `₹${input.amount.toLocaleString('en-IN')} vs limit ₹${agent.maxAmount.toLocaleString('en-IN')}` : 'No mandate limit',
    },
    {
      rule: 'Beneficiary not on watchlist',
      passed: g.score < 1,
      severity: 'hard',
      detail: g.reason,
    },
  ]
  return { checks, hardFail: checks.some((c) => !c.passed && c.severity === 'hard') }
}

export function decide(trust: number, confidence: number, policy: ReturnType<typeof policyGuard>): Decision {
  if (policy.hardFail) return 'BLOCK'
  let decision: Decision =
    trust >= DECISION_BANDS.allow ? 'ALLOW' : trust >= DECISION_BANDS.stepUp ? 'STEP_UP' : trust >= DECISION_BANDS.hold ? 'HOLD' : 'BLOCK'
  const softFail = policy.checks.some((c) => !c.passed && c.severity === 'soft')
  if (softFail && (decision === 'ALLOW' || decision === 'STEP_UP')) decision = 'HOLD'
  if (confidence < 60 && decision === 'ALLOW') decision = 'STEP_UP'
  return decision
}

let sessionCounter = 0

export function runPipeline(
  input: SessionInput,
  timestamp = new Date().toISOString(),
  sessionId?: string,
): PipelineResult {
  const t0 = now()
  const agent = findAgent(input.agentId)
  const identity = identityAgent(input, agent)
  const behaviour = behaviourAgent(input, agent)
  const risk = riskAgent(input, agent)
  const consensus = consensusAgent(identity, behaviour, risk)
  const policy = policyGuard(input, agent, identity.score)
  const decision = decide(consensus.trustScore, consensus.confidence, policy)

  const rationale: string[] = []
  for (const c of policy.checks.filter((c) => !c.passed)) rationale.push(`Policy: ${c.rule} failed — ${c.detail}`)
  for (const r of [identity, behaviour, risk]) {
    const worst = r.findings.find((f) => f.impact === 'critical') ?? r.findings.find((f) => f.impact === 'negative')
    if (worst) rationale.push(`${r.agent}: ${worst.label} — ${worst.detail}`)
  }
  if (rationale.length === 0) rationale.push('All agents and policy checks agree this action is consistent with the mandate')

  if (!sessionId) sessionCounter += 1
  return {
    sessionId: sessionId ?? `SES-LIVE-${String(sessionCounter).padStart(4, '0')}`,
    timestamp,
    input,
    agentName: agent?.name ?? 'Unregistered agent',
    identity,
    behaviour,
    risk,
    consensus,
    policy,
    decision,
    rationale,
    totalLatencyMs: now() - t0,
  }
}

function fnv1a(str: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function toAuditRecord(result: PipelineResult, prevHash: string): AuditRecord {
  const body = {
    timestamp: result.timestamp,
    sessionId: result.sessionId,
    agentId: result.input.agentId,
    agentName: result.agentName,
    action: result.input.action,
    amount: result.input.amount,
    trustScore: result.consensus.trustScore,
    confidence: result.consensus.confidence,
    decision: result.decision,
    topReason: result.rationale[0],
  }
  const hash = fnv1a(prevHash + JSON.stringify(body))
  return { id: `AUD-${hash.slice(0, 6).toUpperCase()}`, ...body, hash, prevHash }
}
