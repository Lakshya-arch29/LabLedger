import { useState } from 'react'
import { getAudit, getReports, useLedgerVersion } from '../../data/ledgerStore'
import { BATCHES } from '../../data/professor'
import { formatDateTime } from '../../lib/dates'

export default function AuditSection() {
  useLedgerVersion()
  const [batch, setBatch] = useState('all')
  const [showAll, setShowAll] = useState(false)
  const audit = getAudit().filter((a) => batch === 'all' || a.batchId === batch)
  const open = getReports().filter((r) => r.status === 'open').length
  const rows = showAll ? audit : audit.slice(0, 15)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-muted">
          {open} mismatch report{open === 1 ? '' : 's'} awaiting review by lab assistants.
        </p>
        <select
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          aria-label="Filter by batch"
          className="h-9 px-2.5 bg-paper border border-rule text-[12px] text-ink-muted focus:outline-none focus:border-pine cursor-pointer"
        >
          <option value="all">All batches</option>
          {BATCHES.map((b) => (
            <option key={b.id} value={b.id}>
              {b.id}
            </option>
          ))}
        </select>
      </div>
      {audit.length === 0 ? (
        <div className="border border-dashed border-rule-strong px-6 py-12 text-center">
          <p className="font-serif text-[22px] text-ink">No changes recorded yet</p>
          <p className="mt-1.5 text-[13px] text-ink-muted">Attendance and marks entered by lab assistants will be logged here.</p>
        </div>
      ) : (
        <ul className="bg-paper border border-rule divide-y divide-rule">
          {rows.map((a) => (
            <li key={a.id} className="px-5 py-3 text-[13px]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-ink">
                  {a.kind.replace(/-/g, ' ')} · <span className="font-mono text-[11.5px] text-ink-muted">{a.batchId} {a.subject}</span>
                </span>
                <span className="font-mono text-[11px] text-ink-faint">{formatDateTime(a.at)}</span>
              </div>
              <p className="mt-0.5 text-ink-muted">
                {a.by}
                {a.name && ` · ${a.name}`}
                {a.expNo && ` · Exp ${a.expNo}`}
                {a.newValue && ` · ${a.oldValue ? `${a.oldValue} → ` : ''}${a.newValue}`}
                {a.reason && ` — ${a.reason}`}
              </p>
            </li>
          ))}
        </ul>
      )}
      {audit.length > 15 && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="h-9 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer">
          {showAll ? 'Show fewer' : `Show all ${audit.length}`}
        </button>
      )}
    </div>
  )
}
