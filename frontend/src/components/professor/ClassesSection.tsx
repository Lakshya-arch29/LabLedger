import { useEffect, useMemo, useState } from 'react'
import {
  BATCHES,
  ENTRY_GRACE_DAYS,
  PLAN_EXPERIMENTS,
  PROFESSOR,
  getBatchStudents,
  planProgress,
  type Batch,
  type BatchStudent,
} from '../../data/professor'
import { attendanceStatus } from '../../data/student'
import { MAX_MARKS } from '../../data/experiments'
import { formatDate, formatShortDate } from '../../lib/dates'
import { AlertIcon } from '../RoleIcons'
import { useLedgerVersion } from '../../data/ledgerStore'

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TONE = {
  good: { text: 'text-good', bar: 'bg-good' },
  warn: { text: 'text-warn', bar: 'bg-warn' },
  bad: { text: 'text-bad', bar: 'bg-bad' },
}

type SortKey = 'roll' | 'attendance' | 'behind'

function batchSummary(batch: Batch) {
  const students = getBatchStudents(batch)
  const conducted = planProgress(batch).filter((p) => p.conducted).length
  const avg = students.reduce((s, x) => s + x.percent, 0) / students.length
  const low = students.filter((s) => s.percent < 60).length
  const pending = students.reduce((s, x) => s + x.pending, 0)
  return { students, conducted, avg, low, pending }
}

export default function ClassesSection({ scopeLabel = `Your batches · ${PROFESSOR.subjectCode}` }: { scopeLabel?: string }) {
  const version = useLedgerVersion()
  const summaries = useMemo(() => BATCHES.map((b) => ({ batch: b, ...batchSummary(b) })), [version])
  const [batchId, setBatchId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>('roll')
  const [openRoll, setOpenRoll] = useState<string | null>(null)

  const current = summaries.find((s) => s.batch.id === batchId) ?? null
  const rows = useMemo(() => {
    if (!current) return []
    const q = query.trim().toLowerCase()
    const list = current.students.filter(
      (s) => (!lowOnly || s.percent < 60) && (!q || s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q)),
    )
    return [...list].sort((a, b) =>
      sort === 'attendance' ? a.percent - b.percent : sort === 'behind' ? b.pending - a.pending : a.roll.localeCompare(b.roll),
    )
  }, [current, query, lowOnly, sort])
  const openStudent = current?.students.find((s) => s.roll === openRoll) ?? null

  return (
    <div className="space-y-8">
      {/* Batches */}
      <div>
        <p className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">
          {scopeLabel}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {summaries.map(({ batch, students, conducted, avg, low, pending }) => {
            const active = batch.id === batchId
            return (
              <button
                key={batch.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setBatchId(active ? null : batch.id)
                  setQuery('')
                  setLowOnly(false)
                }}
                className={`relative text-left p-4 bg-paper border transition-colors cursor-pointer ${
                  active ? 'border-pine' : 'border-rule hover:border-rule-strong'
                }`}
              >
                {active && <span className="absolute inset-x-0 top-0 h-[2px] bg-pine" aria-hidden="true" />}
                <span className="flex items-start justify-between gap-2">
                  <span>
                    <span className={`block font-serif text-[22px] leading-none ${active ? 'text-pine' : 'text-ink'}`}>{batch.id}</span>
                    <span className="block mt-1.5 font-mono text-[10.5px] text-ink-faint">
                      {WEEKDAY[batch.weekday]} {batch.start}–{batch.end} · {batch.lab}
                    </span>
                  </span>
                  {low > 0 && (
                    <span className="shrink-0 px-1.5 py-0.5 border border-bad/40 text-bad font-mono text-[10px]" title="Students below 60%">
                      {low} &lt;60%
                    </span>
                  )}
                </span>
                <span className="mt-4 grid grid-cols-3 gap-2">
                  <Stat label="Students" value={String(students.length)} />
                  <Stat label="Avg att." value={`${Math.round(avg)}%`} tone={TONE[attendanceStatus(avg)].text} />
                  <Stat label="Exps" value={`${conducted}/${PLAN_EXPERIMENTS.length}`} />
                </span>
                <span className="mt-3 block text-[11px] text-ink-faint">
                  {pending ? `${pending} overdue marks entries` : 'All marks up to date'} · Asst. {batch.assistant.name}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {!current && (
        <div className="border border-dashed border-rule-strong px-6 py-14 text-center">
          <p className="font-serif text-[22px] text-ink">Select a batch to see its students</p>
          <p className="mt-1.5 text-[13px] text-ink-muted">Students below 60% attendance are marked in red.</p>
        </div>
      )}

      {current && (
        <section key={current.batch.id} className="reveal bg-paper border border-rule" aria-label={`${current.batch.id} students`}>
          <div className="px-6 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-[24px] leading-tight text-ink">{current.batch.id}</h2>
              <p className="text-[12.5px] text-ink-muted">
                {current.students.length} students · {current.students[0]?.held ?? 0} sessions held ·{' '}
                <span className={current.low ? 'text-bad' : ''}>{current.low} below 60%</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or roll no."
                aria-label="Search students"
                className="h-9 w-[200px] px-3 bg-canvas/60 border border-rule text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-pine"
              />
              <label className="h-9 inline-flex items-center gap-2 px-3 border border-rule text-[12px] text-ink-muted cursor-pointer select-none">
                <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="accent-[var(--ll-bad)]" />
                Below 60% only
              </label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort students"
                className="h-9 px-2.5 bg-paper border border-rule text-[12px] text-ink-muted focus:outline-none focus:border-pine cursor-pointer"
              >
                <option value="roll">Sort: Roll no.</option>
                <option value="attendance">Sort: Lowest attendance</option>
                <option value="behind">Sort: Most behind</option>
              </select>
            </div>
          </div>

          <div className="hidden md:grid grid-cols-[110px_1fr_200px_110px_120px] gap-4 px-6 py-2.5 border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
            <span>Roll no.</span>
            <span>Student</span>
            <span>Attendance</span>
            <span>Marks</span>
            <span>Schedule</span>
          </div>

          {rows.length === 0 ? (
            <p className="px-6 py-10 text-center text-[13px] text-ink-muted">No students match.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {rows.map((s) => {
                const status = attendanceStatus(s.percent)
                const low = s.percent < 60
                return (
                  <li key={s.roll}>
                    <button
                      type="button"
                      onClick={() => setOpenRoll(s.roll)}
                      className={`relative w-full text-left px-6 py-3.5 grid grid-cols-[1fr_auto] md:grid-cols-[110px_1fr_200px_110px_120px] gap-x-4 gap-y-1.5 items-center transition-colors cursor-pointer ${
                        low ? 'bg-bad/[0.07] hover:bg-bad/[0.11]' : 'hover:bg-canvas/60'
                      }`}
                    >
                      {low && <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-bad" aria-hidden="true" />}
                      <span className="hidden md:block font-mono text-[12.5px] text-ink-muted">{s.roll}</span>
                      <span className="min-w-0">
                        <span className={`block text-[14px] truncate ${low ? 'text-bad font-medium' : 'text-ink'}`}>{s.name}</span>
                        <span className="md:hidden block font-mono text-[11px] text-ink-faint">{s.roll}</span>
                      </span>
                      <span className="flex items-center gap-3 max-md:col-start-2 max-md:row-start-1">
                        <span className="hidden md:block flex-1 h-1.5 bg-well" aria-hidden="true">
                          <span className={`block h-full ${TONE[status].bar}`} style={{ width: `${s.percent}%` }} />
                        </span>
                        <span className={`w-11 text-right font-mono text-[13px] font-medium ${TONE[status].text}`}>{Math.round(s.percent)}%</span>
                        <span className="hidden lg:inline font-mono text-[10.5px] text-ink-faint w-12">
                          {s.attended}/{s.held}
                        </span>
                      </span>
                      <span className="font-mono text-[12px] text-ink-muted">
                        {s.marked}/{s.experiments.length} entered
                      </span>
                      <span>
                        {s.pending ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-warn/40 text-warn text-[11px]">
                            <AlertIcon className="w-3 h-3" />
                            {s.pending} behind
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 border border-good/35 text-good text-[11px]">On track</span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {openStudent && current && <StudentDrawer student={openStudent} batch={current.batch} onClose={() => setOpenRoll(null)} />}
    </div>
  )
}

function Stat({ label, value, tone = 'text-ink' }: { label: string; value: string; tone?: string }) {
  return (
    <span>
      <span className="block font-mono text-[9.5px] tracking-[0.1em] uppercase text-ink-faint">{label}</span>
      <span className={`block mt-0.5 font-mono text-[14px] ${tone}`}>{value}</span>
    </span>
  )
}

export function StudentDrawer({ student, batch, onClose }: { student: BatchStudent; batch: Batch; onClose: () => void }) {
  const plan = planProgress(batch)
  const remaining = plan.filter((p) => !p.conducted)
  const pendingList = student.experiments.filter((e) => e.status === 'pending')
  const dueList = student.experiments.filter((e) => e.status === 'due')
  const status = attendanceStatus(student.percent)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`${student.name} marks`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40 cursor-default" />
      <aside className="drawer-in relative h-full w-full max-w-[560px] bg-paper border-l border-rule overflow-y-auto">
        <div className="sticky top-0 z-10 bg-paper border-b border-rule px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 border border-rule bg-well flex items-center justify-center font-serif text-[16px] text-ink" aria-hidden="true">
              {student.initials}
            </span>
            <div>
              <p className="font-serif text-[22px] leading-tight text-ink">{student.name}</p>
              <p className="font-mono text-[11px] text-ink-faint">
                {student.roll} · {batch.id} · {PROFESSOR.subjectCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

        <dl className="grid grid-cols-3 border-b border-rule">
          <div className="px-6 py-4 border-r border-rule">
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Attendance</dt>
            <dd className={`mt-1 font-serif text-[28px] leading-none ${TONE[status].text}`}>{Math.round(student.percent)}%</dd>
            <dd className="mt-1 font-mono text-[10.5px] text-ink-faint">
              {student.attended}/{student.held} sessions
            </dd>
          </div>
          <div className="px-6 py-4 border-r border-rule">
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Average</dt>
            <dd className="mt-1 font-serif text-[28px] leading-none text-ink">
              {student.average === null ? '—' : Math.round(student.average)}
              <span className="text-[13px] text-ink-faint"> /{MAX_MARKS}</span>
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Behind</dt>
            <dd className={`mt-1 font-serif text-[28px] leading-none ${student.pending ? 'text-warn' : 'text-good'}`}>{student.pending}</dd>
            <dd className="mt-1 font-mono text-[10.5px] text-ink-faint">overdue entries</dd>
          </div>
        </dl>

        {student.percent < 60 && (
          <p className="mx-6 mt-5 px-4 py-3 border border-bad/40 bg-bad/10 text-[13px] text-ink">
            <span className="font-medium text-bad">Attendance below 60%.</span> The student is at risk of not being allowed to submit term work.
          </p>
        )}
        <p className={`mx-6 mt-5 px-4 py-3 border text-[13px] leading-relaxed ${student.pending ? 'border-warn/40 bg-warn/10' : 'border-good/35 bg-good/10'} text-ink`}>
          {student.pending ? (
            <>
              <span className="font-medium">Behind schedule by {student.pending} experiment{student.pending === 1 ? '' : 's'}.</span>{' '}
              {pendingList.map((e) => `Exp ${e.no}`).join(', ')} {pendingList.length === 1 ? 'was' : 'were'} conducted more than {ENTRY_GRACE_DAYS} days ago
              but no marks are entered yet.
            </>
          ) : (
            <>
              <span className="font-medium">On track.</span>{' '}
              {dueList.length
                ? `Marks for ${dueList.map((e) => `Exp ${e.no}`).join(', ')} are due within ${ENTRY_GRACE_DAYS} days of the session.`
                : 'Marks are entered for every experiment conducted so far.'}
            </>
          )}
        </p>

        <div className="px-6 pt-6 pb-2 font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint grid grid-cols-[32px_1fr_80px_96px] gap-3">
          <span>No.</span>
          <span>Experiment</span>
          <span className="text-right">Marks</span>
          <span>Entered</span>
        </div>
        <ol className="border-t border-rule divide-y divide-rule">
          {student.experiments.map((e) => (
            <li key={e.no} className={`px-6 py-3 grid grid-cols-[32px_1fr_80px_96px] gap-3 items-baseline ${e.status === 'pending' ? 'bg-warn/[0.06]' : ''}`}>
              <span className="font-mono text-[12px] text-ink-faint">{String(e.no).padStart(2, '0')}</span>
              <span>
                <span className="block text-[13px] leading-snug text-ink">{e.name}</span>
                <span className="block font-mono text-[10.5px] text-ink-faint">Conducted {formatDate(e.conductedOn)}</span>
              </span>
              <span className="text-right font-mono text-[14px]">
                {e.marks !== null ? (
                  <span className="text-ink font-medium">
                    {e.marks}
                    <span className="text-[10.5px] font-normal text-ink-faint">/{MAX_MARKS}</span>
                  </span>
                ) : e.status === 'due' ? (
                  <span className="text-[11px] text-ink-faint">Due</span>
                ) : (
                  <span className="text-[11px] text-warn">Overdue</span>
                )}
              </span>
              <span className="font-mono text-[11px] text-ink-muted">{e.enteredOn ? formatShortDate(e.enteredOn) : '—'}</span>
            </li>
          ))}
          {remaining.map((p) => (
            <li key={`r-${p.no}`} className="px-6 py-3 grid grid-cols-[32px_1fr_80px_96px] gap-3 items-baseline text-ink-faint">
              <span className="font-mono text-[12px]">{String(p.no).padStart(2, '0')}</span>
              <span>
                <span className="block text-[13px] leading-snug text-ink-muted">{p.name}</span>
                <span className="block font-mono text-[10.5px]">Planned {formatDate(p.date)}</span>
              </span>
              <span className="text-right text-[11px]">Upcoming</span>
              <span className="font-mono text-[11px]">—</span>
            </li>
          ))}
        </ol>
        <div className="h-8" />
      </aside>
    </div>
  )
}
