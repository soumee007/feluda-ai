export type Permission =
  | 'read_balance'
  | 'read_statement'
  | 'bill_payment'
  | 'transfer_internal'
  | 'transfer_external'
  | 'add_beneficiary'
  | 'update_profile'

export type Decision = 'ALLOW' | 'STEP_UP' | 'HOLD' | 'BLOCK'

export type AgentStatus = 'active' | 'suspended' | 'revoked'

export interface RegisteredAgent {
  id: string
  name: string
  vendor: string
  owner: string
  credentialFingerprint: string
  status: AgentStatus
  permissions: Permission[]
  maxAmount: number
  baseline: {
    requestsPerMinute: number
    activeHours: [number, number]
    homeRegion: string
  }
  registeredAt: string
  riskTier: 'low' | 'medium' | 'high'
}

export interface SessionInput {
  agentId: string
  presentedFingerprint: string
  action: Permission
  amount: number
  beneficiaryId: string
  beneficiaryIsNew: boolean
  beneficiaryAccountAgeDays: number
  requestsPerMinute: number
  sessionMinutes: number
  hourOfDay: number
  region: string
  deviceChanged: boolean
  failedAuthAttempts: number
}

export interface Finding {
  label: string
  impact: 'positive' | 'neutral' | 'negative' | 'critical'
  detail: string
}

export interface AgentReport {
  agent: 'Identity' | 'Behaviour' | 'Risk Intelligence' | 'Consensus' | 'Policy Guard' | 'Audit'
  score: number
  summary: string
  findings: Finding[]
  latencyMs: number
}

export interface PolicyCheck {
  rule: string
  passed: boolean
  severity: 'hard' | 'soft'
  detail: string
}

export interface PipelineResult {
  sessionId: string
  timestamp: string
  input: SessionInput
  agentName: string
  identity: AgentReport
  behaviour: AgentReport
  risk: AgentReport & { fraudProbability: number; features: Record<string, number> }
  consensus: AgentReport & { trustScore: number; confidence: number }
  policy: { checks: PolicyCheck[]; hardFail: boolean }
  decision: Decision
  rationale: string[]
  totalLatencyMs: number
}

export interface AuditRecord {
  id: string
  timestamp: string
  sessionId: string
  agentId: string
  agentName: string
  action: Permission
  amount: number
  trustScore: number
  confidence: number
  decision: Decision
  topReason: string
  hash: string
  prevHash: string
}
