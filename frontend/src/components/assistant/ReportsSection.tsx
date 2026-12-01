import { useMemo, useState } from 'react'
import { BATCHES, getBatchStudents, sessionsForBatch } from '../../data/professor'
import { ASSISTANT_BATCHES, ASSISTANT_STAFF } from '../../data/labAssistant'
import { MAX_MARKS } from '../../data/experiments'
import { getAttendance, getAudit, getReports, resolveReport, useLedgerVersion, type AuditEntry, type AuditKind, type MismatchReport } from '../../data/ledgerStore'
import { formatDate, formatDateTime, formatRelative } from '../../lib/dates'
import { AlertIcon, CheckSealIcon } from '../RoleIcons'

const KIND_LABEL: Record<AuditKind, string> = {
  'attendance-recorded': 'Attendance recorded',
  'attendance-changed': 'Attendance changed',
  'marks-entered': 'Marks entered',
  'marks-changed': 'Marks changed',
  'mismatch-reported': 'Mismatch reported',
  'mismatch-upheld': 'Marks kept after review',
}

const KIND_TONE: Record<AuditKind, string> = {
  'attendance-recorded': 'text-ink-muted border-rule-strong',
  'attendance-changed': 'text-warn border-warn/40',
  'marks-entered': 'text-good border-good/35',
  'marks-changed': 'text-warn border-warn/40',
  'mismatch-reported': 'text-bad border-bad/40',
  'mismatch-upheld': 'text-ink-muted border-rule-strong',
}

type Tab = 'open' | 'resolved'

export default function ReportsSection() {
  const version = useLedgerVersion()
  const batchIds = new Set(ASSISTANT_BATCHES.map((b) => b.id))
  const reports = getReports().filter((r) => batchIds.has(r.batchId))
  const open = reports.filter((r) => r.status === 'open')
  const resolved = reports.filter((r) => r.status !== 'open')
  const [tab, setTab] = useState<Tab>('open')
  const [verifyingId, setVerifyingId] = useState<string | null>(null)
  const audit = useMemo(() => getAudit().filter((a) => batchIds.has(a.batchId)), [version])
  const [showAll, setShowAll] = useState(false)
  const visibleAudit = showAll ? audit : audit.slice(0, 12)

  const list = tab === 'open' ? open : resolved

  return (
    <div className="space-y-10">
      <section aria-label="Mismatch reports" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Report status" className="flex items-center border border-rule bg-paper p-0.5">
            {(
              [
                { id: 'open', label: 'Needs review', count: open.length },
                { id: 'resolved', label: 'Resolved', count: resolved.length },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`h-8 px-3 inline-flex items-center gap-2 text-[12px] transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-pine text-pine-fg font-medium' : 'text-ink-muted hover:text-ink hover:bg-well'
                }`}
              >
                {t.label}
                <span className={`font-mono text-[10px] ${tab === t.id ? 'opacity-80' : 'text-ink-faint'}`}>{t.count}</span>
              </button>
            ))}
          </div>
          <p className="text-[12px] text-ink-faint">Reports raised by students of {ASSISTANT_BATCHES.map((b) => b.id).join(', ')}.</p>
        </div>

        {list.length === 0 ? (
          <div className="border border-dashed border-rule-strong px-6 py-12 text-center">
            <p className="font-serif text-[22px] text-ink">{tab === 'open' ? 'No reports to review' : 'Nothing resolved yet'}</p>
            <p className="mt-1.5 text-[13px] text-ink-muted">
              {tab === 'open' ? 'When a student reports a marks mismatch, it appears here.' : 'Reports you correct or keep will be listed here.'}
            </p>
          </div>
        ) : (
          <ol className="space-y-3">
            {list.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                verifying={verifyingId === r.id}
                onToggle={() => setVerifyingId((id) => (id === r.id ? null : r.id))}
                onDone={() => setVerifyingId(null)}
                audit={audit}
              />
            ))}
          </ol>
        )}
      </section>

      <section aria-label="Change history">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
          <div>
            <h2 className="font-serif text-[22px] text-ink">Change history</h2>
            <p className="text-[12.5px] text-ink-muted">Append-only: every entry and change is kept with who made it and when.</p>
          </div>
          <span className="font-mono text-[11px] text-ink-faint">{audit.length} entries</span>
        </div>
        {audit.length === 0 ? (
          <p className="border border-dashed border-rule-strong px-6 py-8 text-center text-[13px] text-ink-muted">No changes recorded yet.</p>
        ) : (
          <div className="bg-paper border border-rule">
            <ol className="divide-y divide-rule">
              {visibleAudit.map((a) => (
                <AuditRow key={a.id} entry={a} />
              ))}
            </ol>
            {audit.length > 12 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="w-full py-3 border-t border-rule font-mono text-[11px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer"
              >
                {showAll ? 'Show fewer' : `Show all ${audit.length}`}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function AuditRow({ entry: a }: { entry: AuditEntry }) {
  return (
    <li className="px-5 py-3 grid gap-x-4 gap-y-1 md:grid-cols-[150px_150px_1fr] md:items-baseline">
      <time dateTime={a.at.toISOString()} className="font-mono text-[11px] text-ink-faint">
        {formatDateTime(a.at)}
      </time>
      <span>
        <span className={`inline-block px-1.5 py-px border text-[10.5px] ${KIND_TONE[a.kind]}`}>{KIND_LABEL[a.kind]}</span>
      </span>
      <span className="text-[13px] text-ink min-w-0">
        {a.name ? (
          <>
            {a.name} <span className="font-mono text-[11px] text-ink-faint">{a.roll}</span>
          </>
        ) : (
          a.sessionLabel
        )}
        <span className="text-ink-muted">
          {' · '}
          {a.batchId}
          {a.expNo ? ` · Exp ${a.expNo}` : ''}
          {a.name && a.sessionLabel ? ` · ${a.sessionLabel}` : ''}
        </span>
        {(a.oldValue || a.newValue) && (
          <span className="ml-2 font-mono text-[12px]">
            {a.oldValue && <span className="text-ink-faint line-through">{a.oldValue}</span>}
            {a.oldValue && a.newValue && <span className="text-ink-faint"> → </span>}
            {a.newValue && <span className="text-ink">{a.newValue}</span>}
          </span>
        )}
        <span className="block text-[11.5px] text-ink-faint">
          by {a.by}
          {a.reason ? ` — “${a.reason}”` : ''}
        </span>
      </span>
    </li>
  )
}

function ReportCard({
  report: r,
  verifying,
  onToggle,
  onDone,
  audit,
}: {
  report: MismatchReport
  verifying: boolean
  onToggle: () => void
  onDone: () => void
  audit: AuditEntry[]
}) {
  const batch = BATCHES.find((b) => b.id === r.batchId)!
  const student = getBatchStudents(batch).find((s) => s.roll === r.roll)
  const entry = student?.experiments.find((e) => e.no === r.expNo)
  const currentMarks = entry?.marks ?? null
  const expSession = sessionsForBatch(batch).find((s) => s.experimentNo === r.expNo)
  const present = expSession ? (getAttendance(expSession.id)?.[r.roll] ?? student?.presence[expSession.id]) : undefined
  const history = audit.filter((a) => a.roll === r.roll && a.batchId === r.batchId && a.expNo === r.expNo)
  const diff = r.claimedMarks !== null && currentMarks !== null ? r.claimedMarks - currentMarks : null

  const [value, setValue] = useState(String(r.claimedMarks ?? currentMarks ?? ''))
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (mode: 'correct' | 'keep') => {
    if (!reason.trim()) {
      setError('Write what you checked (for example, the certified journal) before resolving.')
      return
    }
    if (mode === 'correct') {
      const n = Number(value)
      if (!Number.isInteger(n) || n < 0 || n > MAX_MARKS) {
        setError(`Corrected marks must be a whole number from 0 to ${MAX_MARKS}.`)
        return
      }
      if (n === currentMarks) {
        setError('The corrected value is the same as the recorded marks. Choose “Keep recorded marks” instead.')
        return
      }
      resolveReport({ id: r.id, by: ASSISTANT_STAFF, reason: reason.trim(), correctedTo: n })
    } else {
      resolveReport({ id: r.id, by: ASSISTANT_STAFF, reason: reason.trim() })
    }
    onDone()
  }

  return (
    <li className={`bg-paper border ${r.status === 'open' ? 'border-rule-strong' : 'border-rule'}`}>
      <div className="p-5 sm:p-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-start">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[15px] font-medium text-ink">{r.name}</span>
            <span className="font-mono text-[11px] text-ink-faint">{r.roll}</span>
            <span className="px-1.5 py-px border border-rule font-mono text-[10px] text-ink-muted">{r.batchId}</span>
            {r.status === 'open' && (
              <span className="inline-flex items-center gap-1 px-1.5 py-px border border-bad/40 text-bad text-[10.5px]">
                <AlertIcon className="w-3 h-3" /> Needs review
              </span>
            )}
            {r.status === 'corrected' && <span className="px-1.5 py-px border border-good/35 text-good text-[10.5px]">Corrected</span>}
            {r.status === 'upheld' && <span className="px-1.5 py-px border border-rule-strong text-ink-muted text-[10.5px]">Marks kept</span>}
          </p>
          <p className="mt-1.5 text-[13.5px] text-ink">
            {r.subject} · Experiment {r.expNo}: <span className="text-ink-muted">{r.expName}</span>
          </p>
          <p className="mt-2 text-[13px] text-ink-muted max-w-[64ch]">“{r.note}”</p>
          <p className="mt-2 font-mono text-[11px] text-ink-faint" title={formatDateTime(r.reportedAt)}>
            Reported {formatRelative(r.reportedAt)}
            {r.resolvedAt && ` · Resolved ${formatRelative(r.resolvedAt)}`}
          </p>
          {r.resolution && (
            <p className="mt-2 text-[12.5px] text-ink">
              <span className="text-ink-faint">Resolution:</span> {r.resolution}
              {r.status === 'corrected' && r.correctedTo !== undefined && <span className="font-mono"> · set to {r.correctedTo}</span>}
            </p>
          )}
        </div>

        <div className="flex md:flex-col items-end gap-4 md:gap-3">
          <dl className="flex gap-5 text-right">
            <div>
              <dt className="font-mono text-[9.5px] tracking-[0.12em] uppercase text-ink-faint">Recorded</dt>
              <dd className="font-serif text-[26px] leading-none text-ink">{r.status === 'open' ? (currentMarks ?? '—') : (r.recordedMarks ?? '—')}</dd>
            </div>
            <div>
              <dt className="font-mono text-[9.5px] tracking-[0.12em] uppercase text-ink-faint">Claimed</dt>
              <dd className={`font-serif text-[26px] leading-none ${diff ? 'text-warn' : 'text-ink'}`}>{r.claimedMarks ?? '—'}</dd>
            </div>
          </dl>
          {r.status === 'open' && (
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={verifying}
              className={`h-9 px-4 text-[12.5px] font-medium transition-colors cursor-pointer ${
                verifying ? 'border border-rule text-ink-muted hover:text-ink' : 'bg-pine hover:bg-pine-hover text-pine-fg'
              }`}
            >
              {verifying ? 'Cancel' : 'Verify'}
            </button>
          )}
        </div>
      </div>

      {verifying && (
        <div className="reveal border-t border-rule grid lg:grid-cols-[1fr_340px]">
          <div className="p-5 sm:p-6 lg:border-r border-rule space-y-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Current entry</p>
              <p className="mt-1 text-[13.5px] text-ink">
                {currentMarks !== null ? (
                  <>
                    <span className="font-mono">{currentMarks}/{MAX_MARKS}</span>
                    {entry?.enteredOn && ` · entered ${formatDate(entry.enteredOn)}`}
                    {entry?.enteredBy && ` by ${entry.enteredBy.name}`}
                  </>
                ) : (
                  'No marks entered'
                )}
              </p>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                Experiment session {expSession ? formatDate(expSession.date) : '—'} ·{' '}
                {present === undefined ? 'attendance not recorded' : present ? <span className="text-good">present</span> : <span className="text-bad">absent</span>}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">History for this entry</p>
              {history.length === 0 ? (
                <p className="mt-1 text-[12.5px] text-ink-faint">No changes since the original entry.</p>
              ) : (
                <ol className="mt-1.5 space-y-1.5">
                  {history.map((h) => (
                    <li key={h.id} className="text-[12px] text-ink-muted">
                      <span className="font-mono text-[11px] text-ink-faint">{formatDateTime(h.at)}</span> · {KIND_LABEL[h.kind]}
                      {h.oldValue || h.newValue ? ` (${h.oldValue ?? '—'} → ${h.newValue ?? '—'})` : ''} · {h.by}
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <p className="flex items-start gap-2 text-[12px] text-ink-faint">
              <CheckSealIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Check the student’s journal certified by the professor before changing anything.
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            <label className="block">
              <span className="block font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint mb-1.5">Correct marks to</span>
              <input
                type="number"
                min={0}
                max={MAX_MARKS}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="h-10 w-28 px-3 bg-canvas/60 border border-rule-strong/80 font-mono text-[15px] text-ink focus:outline-none focus:bg-paper focus:border-pine"
              />
              <span className="ml-2 font-mono text-[12px] text-ink-faint">/ {MAX_MARKS}</span>
            </label>
            <label className="block">
              <span className="block font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint mb-1.5">What you verified</span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="e.g. Journal certified at 86 on 14 Oct by Prof. Kulkarni"
                className="w-full px-3 py-2 bg-canvas/60 border border-rule-strong/80 text-[13px] text-ink placeholder:text-ink-faint/70 focus:outline-none focus:bg-paper focus:border-pine resize-y"
              />
            </label>
            {error && <p className="text-[12px] text-oxide">{error}</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => submit('correct')}
                className="h-9 px-4 bg-pine hover:bg-pine-hover text-pine-fg text-[12.5px] font-medium transition-colors cursor-pointer"
              >
                Correct marks
              </button>
              <button
                type="button"
                onClick={() => submit('keep')}
                className="h-9 px-4 border border-rule text-[12.5px] text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer"
              >
                Keep recorded marks
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  )
}
