'use client'

import { AGENT_REGISTRY, ALL_PERMISSIONS, BENEFICIARIES, PERMISSION_LABELS, REGIONS } from '@/lib/feluda/data'
import type { Permission, SessionInput } from '@/lib/feluda/types'

const fieldClass =
  'h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30'

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  )
}

function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 text-sm">
      {label}
      <input id={id} type="checkbox" className="size-4 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

export function SessionForm({ value, onChange }: { value: SessionInput; onChange: (v: SessionInput) => void }) {
  const set = <K extends keyof SessionInput>(k: K, v: SessionInput[K]) => onChange({ ...value, [k]: v })
  const agent = AGENT_REGISTRY.find((a) => a.id === value.agentId)

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id="agent" label="Claimed agent">
        <select
          id="agent"
          className={fieldClass}
          value={value.agentId}
          onChange={(e) => {
            const a = AGENT_REGISTRY.find((x) => x.id === e.target.value)
            onChange({ ...value, agentId: e.target.value, presentedFingerprint: a?.credentialFingerprint ?? 'fp:unknown' })
          }}
        >
          {AGENT_REGISTRY.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.id}) — {a.status}
            </option>
          ))}
          <option value="AGT-UNK">Unregistered agent (AGT-UNK)</option>
        </select>
      </Field>
      <Field id="fp" label="Presented credential fingerprint">
        <input id="fp" className={`${fieldClass} font-mono`} value={value.presentedFingerprint} onChange={(e) => set('presentedFingerprint', e.target.value)} />
      </Field>
      <Field id="action" label="Requested action">
        <select id="action" className={fieldClass} value={value.action} onChange={(e) => set('action', e.target.value as Permission)}>
          {ALL_PERMISSIONS.map((p) => (
            <option key={p} value={p}>
              {PERMISSION_LABELS[p]}
              {agent && !agent.permissions.includes(p) ? ' (not in mandate)' : ''}
            </option>
          ))}
        </select>
      </Field>
      <Field id="amount" label={`Amount (₹)${agent ? ` · limit ₹${agent.maxAmount.toLocaleString('en-IN')}` : ''}`}>
        <input id="amount" type="number" min={0} className={`${fieldClass} font-mono`} value={value.amount} onChange={(e) => set('amount', Math.max(0, Number(e.target.value) || 0))} />
      </Field>
      <Field id="benef" label="Beneficiary">
        <select id="benef" className={fieldClass} value={value.beneficiaryId} onChange={(e) => set('beneficiaryId', e.target.value)}>
          {BENEFICIARIES.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="age" label="Beneficiary account age (days)">
        <input id="age" type="number" min={0} className={`${fieldClass} font-mono`} value={value.beneficiaryAccountAgeDays} onChange={(e) => set('beneficiaryAccountAgeDays', Math.max(0, Number(e.target.value) || 0))} />
      </Field>
      <Field id="rpm" label={`Requests / minute${agent ? ` · baseline ${agent.baseline.requestsPerMinute}` : ''}`}>
        <input id="rpm" type="number" min={1} className={`${fieldClass} font-mono`} value={value.requestsPerMinute} onChange={(e) => set('requestsPerMinute', Math.max(1, Number(e.target.value) || 1))} />
      </Field>
      <Field id="hour" label={`Hour of day${agent ? ` · usual ${agent.baseline.activeHours[0]}–${agent.baseline.activeHours[1]}` : ''}`}>
        <input id="hour" type="number" min={0} max={23} className={`${fieldClass} font-mono`} value={value.hourOfDay} onChange={(e) => set('hourOfDay', Math.min(23, Math.max(0, Number(e.target.value) || 0)))} />
      </Field>
      <Field id="region" label={`Session region${agent ? ` · home ${agent.baseline.homeRegion}` : ''}`}>
        <select id="region" className={fieldClass} value={value.region} onChange={(e) => set('region', e.target.value)}>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </Field>
      <Field id="mins" label="Session duration (minutes)">
        <input id="mins" type="number" min={0} className={`${fieldClass} font-mono`} value={value.sessionMinutes} onChange={(e) => set('sessionMinutes', Math.max(0, Number(e.target.value) || 0))} />
      </Field>
      <Field id="fails" label="Failed auth attempts">
        <input id="fails" type="number" min={0} className={`${fieldClass} font-mono`} value={value.failedAuthAttempts} onChange={(e) => set('failedAuthAttempts', Math.max(0, Number(e.target.value) || 0))} />
      </Field>
      <div className="flex flex-col gap-2 sm:justify-end">
        <Toggle id="newb" label="New beneficiary" checked={value.beneficiaryIsNew} onChange={(v) => set('beneficiaryIsNew', v)} />
        <Toggle id="dev" label="Device changed" checked={value.deviceChanged} onChange={(v) => set('deviceChanged', v)} />
      </div>
    </div>
  )
}
