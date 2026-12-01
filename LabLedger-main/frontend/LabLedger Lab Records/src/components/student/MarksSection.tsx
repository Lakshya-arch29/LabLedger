import { useMemo, useState } from 'react'
import {
  EXPERIMENTS_PER_SUBJECT,
  MAX_MARKS,
  SUBJECT_PLANS,
  experimentsFor,
  summarise,
  type ExperimentRecord,
  type ExperimentStatus,
} from '../../data/experiments'
import { formatDate, formatShortDate } from '../../lib/dates'
import { AlertIcon } from '../RoleIcons'
import { getReports, reportMismatch, useLedgerVersion, type ReportStatus } from '../../data/ledgerStore'
import { STUDENT_PROFILE } from '../../data/student'

const REPORT_LABEL: Record<ReportStatus, string> = {
  open: 'Mismatch reported · awaiting review',
  corrected: 'Mismatch corrected',
  upheld: 'Reviewed · marks kept',
}

const STATUS_META: Record<ExperimentStatus, { label: string; chip: string; cell: string }> = {
  marked: { label: 'Marks entered', chip: 'text-good border-good/35 bg-good/10', cell: 'bg-good' },
  pending: { label: 'Marks pending', chip: 'text-warn border-warn/40 bg-warn/10', cell: 'bg-warn' },
  upcoming: { label: 'Upcoming', chip: 'text-ink-faint border-rule bg-transparent', cell: 'bg-rule' },
}

function listNumbers(nums: number[]) {
  if (nums.length === 1) return `Experiment ${nums[0]}`
  return `Experiments ${nums.slice(0, -1).join(', ')} and ${nums[nums.length - 1]}`
}

export default function MarksSection() {
  const version = useLedgerVersion()
  const subjects = useMemo(
    () =>
      SUBJECT_PLANS.map((plan) => {
        const records = experimentsFor(plan)
        return { plan, records, ...summarise(records) }
      }),
    [version],
  )
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [reported, setReported] = useState<Record<string, boolean>>({})
  const selected = subjects.find((s) => s.plan.code === selectedCode) ?? null

  return (
    <div className="space-y-8">
      {/* Subject picker */}
      <div>
        <p className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">Select a subject</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {subjects.map(({ plan, records, marked, pending, upcoming }) => {
            const active = plan.code === selectedCode
            return (
              <button
                key={plan.code}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCode(active ? null : plan.code)}
                className={`group relative text-left p-4 border transition-colors cursor-pointer flex flex-col gap-4 ${
                  active ? 'bg-paper border-pine' : 'bg-paper border-rule hover:border-rule-strong'
                }`}
              >
                {active && <span className="absolute inset-x-0 top-0 h-[2px] bg-pine" aria-hidden="true" />}
                <span className="flex items-start justify-between gap-2">
                  <span>
                    <span className={`block text-[15px] font-medium ${active ? 'text-pine' : 'text-ink'}`}>{plan.code}</span>
                    <span className="block mt-0.5 text-[11.5px] leading-snug text-ink-faint">{plan.name}</span>
                  </span>
                  {pending.length > 0 && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 border border-warn/40 text-warn font-mono text-[10px]">
                      <AlertIcon className="w-3 h-3" />
                      {pending.length}
                    </span>
                  )}
                </span>

                <span className="flex gap-[3px]" aria-hidden="true">
                  {records.map((r) => (
                    <span key={r.no} className={`h-1.5 flex-1 ${STATUS_META[r.status].cell}`} />
                  ))}
                </span>

                <span className="flex items-center justify-between font-mono text-[10.5px] text-ink-faint">
                  <span>
                    <span className="text-ink">{marked.length}</span>/{EXPERIMENTS_PER_SUBJECT} marked
                  </span>
                  <span>{upcoming.length ? `${upcoming.length} upcoming` : 'All conducted'}</span>
                </span>
              </button>
            )
          })}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-ink-muted">
          {(Object.keys(STATUS_META) as ExperimentStatus[]).map((k) => (
            <li key={k} className="flex items-center gap-2">
              <span className={`w-3 h-1.5 ${STATUS_META[k].cell}`} aria-hidden="true" />
              {STATUS_META[k].label}
            </li>
          ))}
        </ul>
      </div>

      {!selected && (
        <div className="border border-dashed border-rule-strong px-6 py-14 text-center">
          <p className="font-serif text-[22px] text-ink">Choose a subject to see its experiments</p>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            Marks are entered by the lab assistant once the professor certifies your journal.
          </p>
        </div>
      )}

      {selected && (
        <section key={selected.plan.code} className="reveal bg-paper border border-rule" aria-label={`${selected.plan.code} experiments`}>
          {/* Header */}
          <div className="px-6 py-5 border-b border-rule flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 className="font-serif text-[26px] leading-tight text-ink">{selected.plan.name}</h2>
              <p className="mt-1 text-[12.5px] text-ink-muted">
                {selected.plan.professor.name} · Marks entered by {selected.plan.assistant.name}{' '}
                <span className="font-mono text-[11px] text-ink-faint">({selected.plan.assistant.id})</span> · {selected.plan.lab}
              </p>
            </div>
            <dl className="flex gap-7">
              <div>
                <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Average</dt>
                <dd className="mt-1 font-serif text-[26px] leading-none text-ink">
                  {selected.average === null ? '—' : Math.round(selected.average)}
                  <span className="text-[14px] text-ink-faint"> /{MAX_MARKS}</span>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Conducted</dt>
                <dd className="mt-1 font-serif text-[26px] leading-none text-ink">
                  {EXPERIMENTS_PER_SUBJECT - selected.upcoming.length}
                  <span className="text-[14px] text-ink-faint"> /{EXPERIMENTS_PER_SUBJECT}</span>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Pending</dt>
                <dd className={`mt-1 font-serif text-[26px] leading-none ${selected.pending.length ? 'text-warn' : 'text-good'}`}>
                  {selected.pending.length}
                </dd>
              </div>
            </dl>
          </div>

          {/* Behind banner */}
          {selected.pending.length > 0 && (
            <div role="status" className="mx-6 mt-5 px-4 py-3 border border-warn/40 bg-warn/10 flex items-start gap-3">
              <AlertIcon className="w-4 h-4 mt-0.5 text-warn shrink-0" />
              <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-ink">
                <span className="font-medium">Marks are behind.</span> {listNumbers(selected.pending.map((r) => r.no))}{' '}
                {selected.pending.length === 1 ? 'was' : 'were'} completed but no marks have been entered yet. Get your journal
                certified and check with {selected.plan.assistant.name}.
              </p>
            </div>
          )}

          {/* Table head */}
          <div className="hidden md:grid grid-cols-[52px_1fr_120px_110px_150px_132px] gap-4 px-6 pt-6 pb-2.5 border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
            <span>No.</span>
            <span>Experiment</span>
            <span>Completed on</span>
            <span className="text-right">Marks</span>
            <span>Entered on</span>
            <span>Status</span>
          </div>

          <ol className="divide-y divide-rule">
            {selected.records.map((r) => {
              const key = `${selected.plan.code}-${r.no}`
              // DBMS reports go to the lab assistant's review queue.
              const shared =
                selected.plan.code === 'DBMS'
                  ? getReports().find((x) => x.subject === 'DBMS' && x.roll === STUDENT_PROFILE.rollNo && x.expNo === r.no)
                  : undefined
              return (
                <ExperimentRow
                  key={r.no}
                  record={r}
                  reportLabel={shared ? REPORT_LABEL[shared.status] : reported[key] ? REPORT_LABEL.open : null}
                  onReport={(claimed) => {
                    if (selected.plan.code === 'DBMS') {
                      reportMismatch({
                        roll: STUDENT_PROFILE.rollNo,
                        name: STUDENT_PROFILE.fullName,
                        batchId: STUDENT_PROFILE.batch,
                        subject: 'DBMS',
                        expNo: r.no,
                        expName: r.name,
                        recordedMarks: r.marks,
                        claimedMarks: claimed,
                        note: 'Reported from the student page: marks differ from the certified journal.',
                      })
                    }
                    setReported((prev) => ({ ...prev, [key]: true }))
                  }}
                />
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}

function ExperimentRow({
  record: r,
  reportLabel,
  onReport,
}: {
  record: ExperimentRecord
  reportLabel: string | null
  onReport: (claimed: number | null) => void
}) {
  const meta = STATUS_META[r.status]
  const [reporting, setReporting] = useState(false)
  const [claimed, setClaimed] = useState('')
  const claimedValue = claimed.trim() === '' ? null : Number(claimed)
  const claimedValid = claimedValue === null || (Number.isInteger(claimedValue) && claimedValue >= 0 && claimedValue <= MAX_MARKS)
  return (
    <li
      className={`px-6 py-4 grid grid-cols-[40px_1fr] md:grid-cols-[52px_1fr_120px_110px_150px_132px] gap-x-4 gap-y-2 items-baseline ${
        r.status === 'pending' ? 'bg-warn/[0.06]' : ''
      } ${r.status === 'upcoming' ? 'text-ink-faint' : ''}`}
    >
      <span className="font-mono text-[13px] text-ink-faint">{String(r.no).padStart(2, '0')}</span>

      <span className={`text-[14px] leading-snug ${r.status === 'upcoming' ? 'text-ink-muted' : 'text-ink'}`}>{r.name}</span>

      {/* Mobile meta line */}
      <span className="md:hidden col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11.5px] text-ink-muted">
        <span>{r.status === 'upcoming' ? `Scheduled ${formatShortDate(r.completedOn)}` : `Done ${formatShortDate(r.completedOn)}`}</span>
        {r.marks !== null && (
          <span className="text-ink">
            {r.marks}/{MAX_MARKS}
          </span>
        )}
        {r.enteredOn && <span>Entered {formatShortDate(r.enteredOn)}</span>}
        <span className={`px-1.5 py-0.5 border text-[10px] font-sans ${meta.chip}`}>{meta.label}</span>
      </span>

      {/* Desktop cells */}
      <span className="hidden md:block font-mono text-[12px] text-ink-muted">
        {r.status === 'upcoming' ? (
          <span className="text-ink-faint">Sched. {formatShortDate(r.completedOn)}</span>
        ) : (
          formatDate(r.completedOn)
        )}
      </span>
      <span className="hidden md:block text-right">
        {r.marks !== null ? (
          <span className="font-mono text-[15px] font-medium text-ink">
            {r.marks}
            <span className="text-[11px] font-normal text-ink-faint">/{MAX_MARKS}</span>
          </span>
        ) : (
          <span className="font-mono text-[13px] text-ink-faint">—</span>
        )}
      </span>
      <span className="hidden md:block">
        {r.enteredOn ? (
          <>
            <span className="block font-mono text-[12px] text-ink-muted">{formatDate(r.enteredOn)}</span>
            <span className="block text-[11px] text-ink-faint">by {r.enteredBy?.name}</span>
          </>
        ) : (
          <span className="font-mono text-[12px] text-ink-faint">{r.status === 'pending' ? 'Not entered' : '—'}</span>
        )}
      </span>
      <span className="hidden md:flex flex-col items-start gap-1.5">
        <span className={`px-2 py-0.5 border text-[11px] ${meta.chip}`}>{meta.label}</span>
        {r.status === 'marked' &&
          (reportLabel ? (
            <span className="font-mono text-[10.5px] leading-snug text-ink-faint">{reportLabel}</span>
          ) : (
            <button
              type="button"
              onClick={() => setReporting(true)}
              className="font-mono text-[10.5px] text-ink-faint hover:text-oxide underline underline-offset-2 decoration-rule-strong cursor-pointer"
            >
              Report mismatch
            </button>
          ))}
      </span>
      {r.status === 'marked' && !reportLabel && (
        <span className="md:hidden col-start-2">
          <button
            type="button"
            onClick={() => setReporting(true)}
            className="font-mono text-[10.5px] text-ink-faint hover:text-oxide underline underline-offset-2 decoration-rule-strong cursor-pointer"
          >
            Report mismatch
          </button>
        </span>
      )}
      {reportLabel && <span className="md:hidden col-start-2 font-mono text-[10.5px] text-ink-faint">{reportLabel}</span>}

      {reporting && !reportLabel && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!claimedValid) return
            onReport(claimedValue)
            setReporting(false)
          }}
          className="reveal col-span-full mt-2 px-4 py-3 border border-oxide/30 bg-oxide-tint/60 flex flex-wrap items-center gap-3"
        >
          <span className="text-[12.5px] text-ink">
            Recorded: <span className="font-mono">{r.marks}/{MAX_MARKS}</span>. Marks in your certified journal:
          </span>
          <input
            type="number"
            min={0}
            max={MAX_MARKS}
            value={claimed}
            onChange={(e) => setClaimed(e.target.value)}
            placeholder="e.g. 86"
            aria-label="Marks in your journal"
            className={`h-8 w-20 px-2 bg-paper border font-mono text-[13px] text-ink focus:outline-none ${claimedValid ? 'border-rule-strong focus:border-pine' : 'border-oxide'}`}
          />
          <button type="submit" disabled={!claimedValid} className="h-8 px-3 bg-pine text-pine-fg text-[12px] font-medium cursor-pointer disabled:opacity-50">
            Send report
          </button>
          <button type="button" onClick={() => setReporting(false)} className="h-8 px-2 text-[12px] text-ink-muted hover:text-ink cursor-pointer">
            Cancel
          </button>
        </form>
      )}
    </li>
  )
}
