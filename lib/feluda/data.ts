import type { Permission, RegisteredAgent, SessionInput } from './types'

export const PERMISSION_LABELS: Record<Permission, string> = {
  read_balance: 'Read balance',
  read_statement: 'Read statement',
  bill_payment: 'Bill payment',
  transfer_internal: 'Internal transfer',
  transfer_external: 'External transfer',
  add_beneficiary: 'Add beneficiary',
  update_profile: 'Update profile',
}

export const ALL_PERMISSIONS = Object.keys(PERMISSION_LABELS) as Permission[]

export const AGENT_REGISTRY: RegisteredAgent[] = [
  {
    id: 'AGT-1001',
    name: 'PayAssist',
    vendor: 'Northwind Fintech',
    owner: 'Retail Banking',
    credentialFingerprint: 'fp:7a3c-91e2-44bd',
    status: 'active',
    permissions: ['read_balance', 'read_statement', 'bill_payment', 'transfer_internal'],
    maxAmount: 25000,
    baseline: { requestsPerMinute: 4, activeHours: [7, 22], homeRegion: 'Mumbai' },
    registeredAt: '2026-03-12',
    riskTier: 'low',
  },
  {
    id: 'AGT-1002',
    name: 'TreasuryBot',
    vendor: 'Ledgerline AI',
    owner: 'Corporate Treasury',
    credentialFingerprint: 'fp:c41f-0b77-e93a',
    status: 'active',
    permissions: ['read_balance', 'read_statement', 'transfer_internal', 'transfer_external', 'add_beneficiary'],
    maxAmount: 500000,
    baseline: { requestsPerMinute: 6, activeHours: [9, 19], homeRegion: 'Mumbai' },
    registeredAt: '2026-01-28',
    riskTier: 'medium',
  },
  {
    id: 'AGT-1003',
    name: 'WealthPilot',
    vendor: 'Asterion Labs',
    owner: 'Wealth Management',
    credentialFingerprint: 'fp:5d9e-a210-7fc4',
    status: 'active',
    permissions: ['read_balance', 'read_statement', 'transfer_internal'],
    maxAmount: 200000,
    baseline: { requestsPerMinute: 3, activeHours: [8, 21], homeRegion: 'Bengaluru' },
    registeredAt: '2026-05-04',
    riskTier: 'low',
  },
  {
    id: 'AGT-1004',
    name: 'LoanDesk Copilot',
    vendor: 'Credora Systems',
    owner: 'Lending Operations',
    credentialFingerprint: 'fp:e802-3c5b-19aa',
    status: 'suspended',
    permissions: ['read_balance', 'read_statement', 'update_profile'],
    maxAmount: 0,
    baseline: { requestsPerMinute: 5, activeHours: [9, 18], homeRegion: 'Pune' },
    registeredAt: '2025-11-19',
    riskTier: 'high',
  },
  {
    id: 'AGT-1005',
    name: 'BillMate',
    vendor: 'Quickset Pay',
    owner: 'Digital Channels',
    credentialFingerprint: 'fp:19bb-f6d0-2e71',
    status: 'revoked',
    permissions: ['read_balance', 'bill_payment'],
    maxAmount: 10000,
    baseline: { requestsPerMinute: 8, activeHours: [6, 23], homeRegion: 'Delhi' },
    registeredAt: '2025-09-02',
    riskTier: 'high',
  },
]

export type GraphNodeKind = 'agent' | 'account' | 'device' | 'ip'

export interface GraphNode {
  id: string
  label: string
  kind: GraphNodeKind
  flagged: boolean
  x: number
  y: number
  note: string
}

export const GRAPH_NODES: GraphNode[] = [
  { id: 'AGT-1001', label: 'PayAssist', kind: 'agent', flagged: false, x: 14, y: 22, note: 'Verified retail agent' },
  { id: 'AGT-1002', label: 'TreasuryBot', kind: 'agent', flagged: false, x: 44, y: 14, note: 'Verified treasury agent' },
  { id: 'AGT-1003', label: 'WealthPilot', kind: 'agent', flagged: false, x: 82, y: 20, note: 'Verified wealth agent' },
  { id: 'AGT-UNK', label: 'Unknown agent', kind: 'agent', flagged: true, x: 64, y: 50, note: 'Unregistered credential seen twice' },
  { id: 'ACC-UTIL-01', label: 'MSEB Utility', kind: 'account', flagged: false, x: 10, y: 52, note: 'Known biller' },
  { id: 'ACC-SAV-221', label: 'Savings ••221', kind: 'account', flagged: false, x: 28, y: 44, note: 'Customer own account' },
  { id: 'ACC-VND-88', label: 'Vendor ••088', kind: 'account', flagged: false, x: 52, y: 36, note: 'Corporate vendor, 4 yrs' },
  { id: 'ACC-MULE-07', label: 'Mule ••707', kind: 'account', flagged: true, x: 52, y: 74, note: 'Confirmed mule account (watchlist)' },
  { id: 'ACC-NEW-913', label: 'New acct ••913', kind: 'account', flagged: false, x: 34, y: 82, note: 'Opened 2 days ago, shares device with mule' },
  { id: 'ACC-NEW-450', label: 'New acct ••450', kind: 'account', flagged: false, x: 76, y: 82, note: 'Opened 5 days ago, shares IP with mule' },
  { id: 'ACC-INV-31', label: 'Brokerage ••031', kind: 'account', flagged: false, x: 90, y: 46, note: 'Linked investment account' },
  { id: 'DEV-A91', label: 'Device A91', kind: 'device', flagged: true, x: 40, y: 64, note: 'Emulator signature detected' },
  { id: 'IP-185', label: 'IP 185.220.x', kind: 'ip', flagged: true, x: 70, y: 66, note: 'Anonymising exit node' },
]

export const GRAPH_EDGES: Array<{ source: string; target: string; label: string }> = [
  { source: 'AGT-1001', target: 'ACC-UTIL-01', label: 'pays' },
  { source: 'AGT-1001', target: 'ACC-SAV-221', label: 'transfers' },
  { source: 'AGT-1002', target: 'ACC-VND-88', label: 'pays' },
  { source: 'AGT-1002', target: 'ACC-NEW-913', label: 'attempted' },
  { source: 'AGT-1003', target: 'ACC-INV-31', label: 'transfers' },
  { source: 'AGT-UNK', target: 'ACC-NEW-450', label: 'attempted' },
  { source: 'AGT-UNK', target: 'IP-185', label: 'connects via' },
  { source: 'ACC-NEW-913', target: 'DEV-A91', label: 'logged in on' },
  { source: 'ACC-MULE-07', target: 'DEV-A91', label: 'logged in on' },
  { source: 'ACC-MULE-07', target: 'IP-185', label: 'connects via' },
  { source: 'ACC-NEW-450', target: 'IP-185', label: 'connects via' },
  { source: 'ACC-SAV-221', target: 'ACC-UTIL-01', label: 'pays' },
]

export const BENEFICIARIES = GRAPH_NODES.filter((n) => n.kind === 'account').map((n) => ({
  id: n.id,
  label: n.label,
}))

export interface Scenario {
  id: string
  title: string
  subtitle: string
  expectation: string
  input: SessionInput
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'legit',
    title: 'Legitimate bill payment',
    subtitle: 'PayAssist pays a known utility biller during business hours.',
    expectation: 'Verified identity, normal behaviour, permitted action.',
    input: {
      agentId: 'AGT-1001',
      presentedFingerprint: 'fp:7a3c-91e2-44bd',
      action: 'bill_payment',
      amount: 2400,
      beneficiaryId: 'ACC-UTIL-01',
      beneficiaryIsNew: false,
      beneficiaryAccountAgeDays: 2900,
      requestsPerMinute: 3,
      sessionMinutes: 6,
      hourOfDay: 11,
      region: 'Mumbai',
      deviceChanged: false,
      failedAuthAttempts: 0,
    },
  },
  {
    id: 'compromised',
    title: 'Compromised trusted agent',
    subtitle: 'TreasuryBot has valid credentials but behaves abnormally at 3 AM.',
    expectation: 'Identity is valid — behaviour and risk evidence must override it.',
    input: {
      agentId: 'AGT-1002',
      presentedFingerprint: 'fp:c41f-0b77-e93a',
      action: 'transfer_external',
      amount: 480000,
      beneficiaryId: 'ACC-NEW-913',
      beneficiaryIsNew: true,
      beneficiaryAccountAgeDays: 2,
      requestsPerMinute: 48,
      sessionMinutes: 1,
      hourOfDay: 3,
      region: 'Singapore',
      deviceChanged: true,
      failedAuthAttempts: 0,
    },
  },
  {
    id: 'impersonation',
    title: 'Agent impersonation',
    subtitle: 'An unknown credential claims to be WealthPilot and adds a beneficiary.',
    expectation: 'Credential mismatch and unpermitted action must be blocked.',
    input: {
      agentId: 'AGT-1003',
      presentedFingerprint: 'fp:0000-dead-beef',
      action: 'add_beneficiary',
      amount: 0,
      beneficiaryId: 'ACC-NEW-450',
      beneficiaryIsNew: true,
      beneficiaryAccountAgeDays: 5,
      requestsPerMinute: 12,
      sessionMinutes: 2,
      hourOfDay: 14,
      region: 'Bengaluru',
      deviceChanged: true,
      failedAuthAttempts: 3,
    },
  },
]

export const REGIONS = ['Mumbai', 'Bengaluru', 'Delhi', 'Pune', 'Singapore', 'Frankfurt']
