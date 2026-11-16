'use client'

import useSWR from 'swr'
import { SCENARIOS } from './data'
import { runPipeline, toAuditRecord } from './engine'
import type { AuditRecord, PipelineResult } from './types'

const AUDIT_KEY = 'feluda/audit'

const seedInputs = [
  { s: 0, ts: '2026-11-16T08:12:04.000Z', patch: {} },
  { s: 0, ts: '2026-11-16T08:47:31.000Z', patch: { amount: 18200, action: 'transfer_internal' as const, beneficiaryId: 'ACC-SAV-221' } },
  { s: 1, ts: '2026-11-16T09:03:10.000Z', patch: {} },
  { s: 0, ts: '2026-11-16T09:20:55.000Z', patch: { amount: 31000, action: 'transfer_internal' as const, beneficiaryId: 'ACC-SAV-221' } },
  { s: 2, ts: '2026-11-16T10:05:42.000Z', patch: {} },
  {
    s: 1,
    ts: '2026-11-16T10:41:19.000Z',
    patch: { hourOfDay: 10, requestsPerMinute: 7, region: 'Mumbai', deviceChanged: false, amount: 140000, beneficiaryId: 'ACC-VND-88', beneficiaryIsNew: false, beneficiaryAccountAgeDays: 1500, sessionMinutes: 8 },
  },
  {
    s: 1,
    ts: '2026-11-16T11:15:08.000Z',
    patch: { hourOfDay: 18, requestsPerMinute: 9, region: 'Mumbai', deviceChanged: true, amount: 210000, beneficiaryId: 'ACC-VND-88', beneficiaryIsNew: true, beneficiaryAccountAgeDays: 400, sessionMinutes: 4 },
  },
  { s: 0, ts: '2026-11-16T11:58:27.000Z', patch: { agentId: 'AGT-1005', presentedFingerprint: 'fp:19bb-f6d0-2e71' } },
]

export function buildSeedResults(): PipelineResult[] {
  return seedInputs.map(({ s, ts, patch }, i) =>
    runPipeline({ ...SCENARIOS[s].input, ...patch }, ts, `SES-20261116-${String(i + 1).padStart(4, '0')}`),
  )
}

function buildSeedAudit(): AuditRecord[] {
  const records: AuditRecord[] = []
  let prev = '00000000'
  for (const r of buildSeedResults()) {
    const rec = toAuditRecord(r, prev)
    records.unshift(rec)
    prev = rec.hash
  }
  return records
}

const SEED_AUDIT = buildSeedAudit()

export function useAuditLog() {
  const { data, mutate } = useSWR<AuditRecord[]>(AUDIT_KEY, null, {
    fallbackData: SEED_AUDIT,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })
  const records = data ?? SEED_AUDIT

  const append = (result: PipelineResult) => {
    mutate(
      (current) => {
        const list = current ?? SEED_AUDIT
        return [toAuditRecord(result, list[0]?.hash ?? '00000000'), ...list]
      },
      { revalidate: false },
    )
  }

  return { records, append }
}
