import { useEffect, useMemo, useState } from 'react'
import {
  PROFESSOR,
  getBatchStudents,
  planProgress,
  sessionsForBatch,
  type BatchStudent,
  type LabSession,
} from '../../data/professor'
import { ASSISTANT_BATCHES, ASSISTANT_STAFF } from '../../data/labAssistant'
import { MAX_MARKS } from '../../data/experiments'
import { getAttendance, recordAttendance, saveMarks, useLedgerVersion } from '../../data/ledgerStore'
import { TODAY, addDays, formatDate, formatShortDate, startOfDay } from '../../lib/dates'
import { ArrowLeftIcon, ArrowRightIcon, CheckSealIcon, DownloadIcon } from '../RoleIcons'

type Mode = 'attendance' | 'marks'

function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

function longDate(date: Date) {
  return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Attendance for a session, if it has been recorded (earlier sessions, or saved today). */
function sessionAttendance(session: LabSession, students: BatchStudent[]): Record<string, boolean> | null {
  const saved = getAttendance(session.id)
  if (saved) return saved
  if (session.date < startOfDay(TODAY)) {
    return Object.fromEntries(students.map((s) => [s.roll, !!s.presence[session.id]]))
  }
  return null
}

/** The experiment whose marks are normally entered at this session. */
function defaultExperiment(session: LabSession, students: BatchStudent[]) {
  if (session.experimentNo) return session.experimentNo
  const conducted = planProgress(session.batch).filter((p) => p.conducted && p.date <= session.date)
  const withGaps = [...conducted].reverse().find((p) => students.some((s) => s.experiments.find((e) => e.no === p.no)?.marks == null))
  return (withGaps ?? conducted[conducted.length - 1])?.no ?? 1
}

function marksProgress(no: number, students: BatchStudent[]) {
  return students.filter((s) => s.experiments.find((e) => e.no === no)?.marks != null).length
}

export default function EntrySection({ initialSessionId }: { initialSessionId: string | null }) {
  const version = useLedgerVersion()
  const allSessions = useMemo(() => ASSISTANT_BATCHES.flatMap(sessionsForBatch), [])
  const todays = allSessions.filter((s) => sameDay(s.date, TODAY)).sort((a, b) => a.batch.start.localeCompare(b.batch.start))
  const recent = allSessions
    .filter((s) => s.date < startOfDay(TODAY) && s.date >= addDays(startOfDay(TODAY), -21))
    .sort((a, b) => b.date.getTime() - a.date.getTime())

  const [sessionId, setSessionId] = useState<string | null>(initialSessionId)
  const [mode, setMode] = useState<Mode | null>(null)
  useEffect(() => {
    if (initialSessionId) {
      setSessionId(initialSessionId)
      setMode(null)
    }
  }, [initialSessionId])

  const session = allSessions.find((s) => s.id === sessionId) ?? null
  const students = useMemo(() => (session ? getBatchStudents(session.batch) : []), [session, version])

  if (!session) {
    return (
      <div className="space-y-8">
        <SessionGroup
          title={`Today · ${longDate(TODAY)}`}
          sessions={todays}
          empty="No practicals are scheduled for your batches today. Pick a recent session below to catch up on attendance or marks."
          onPick={(s) => {
            setSessionId(s.id)
            setMode(null)
          }}
          highlight
        />
        <SessionGroup
          title="Recent sessions · last 3 weeks"
          sessions={recent}
          empty="No recent sessions."
          onPick={(s) => {
            setSessionId(s.id)
            setMode(null)
          }}
        />
      </div>
    )
  }

  const attendance = sessionAttendance(session, students)
  const expNo = defaultExperiment(session, students)
  const entered = marksProgress(expNo, students)

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => {
          setSessionId(null)
          setMode(null)
        }}
        className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted hover:text-ink cursor-pointer"
      >
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        All sessions
      </button>

      <div className="bg-paper border border-rule px-6 py-5">
        <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
          {longDate(session.date)} · {session.batch.start}–{session.batch.end} · {session.batch.lab}
        </p>
        <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
          {session.batch.id} · {PROFESSOR.subjectCode}
        </h2>
        <p className="mt-1 text-[13px] text-ink-muted">
          {session.experimentNo ? (
            <>
              <span className="text-ink">Experiment {session.experimentNo}:</span> {session.label}
            </>
          ) : (
            session.label
          )}{' '}
          · {PROFESSOR.shortName}
        </p>
      </div>

      {/* Choose what to record */}
      <div className="grid gap-3 sm:grid-cols-2">
        <ModeCard
          active={mode === 'attendance'}
          title="Attendance"
          status={
            attendance
              ? `Recorded · ${Object.values(attendance).filter(Boolean).length} of ${students.length} present`
              : 'Not taken yet'
          }
          done={!!attendance}
          onClick={() => setMode('attendance')}
        />
        <ModeCard
          active={mode === 'marks'}
          title="Marks entry"
          status={`Experiment ${expNo} · ${entered} of ${students.length} entered`}
          done={entered === students.length}
          onClick={() => setMode('marks')}
        />
      </div>

      {mode === 'attendance' && <AttendancePanel key={`a-${session.id}`} session={session} students={students} saved={attendance} />}
      {mode === 'marks' && <MarksPanel key={`m-${session.id}`} session={session} students={students} initialExp={expNo} />}
    </div>
  )
}

function SessionGroup({
  title,
  sessions,
  empty,
  onPick,
  highlight = false,
}: {
  title: string
  sessions: LabSession[]
  empty: string
  onPick: (s: LabSession) => void
  highlight?: boolean
}) {
  const version = useLedgerVersion()
  return (
    <section>
      <h2 className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">{title}</h2>
      {sessions.length === 0 ? (
        <p className="border border-dashed border-rule-strong px-6 py-8 text-center text-[13px] text-ink-muted">{empty}</p>
      ) : (
        <div className={`grid gap-3 ${highlight ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3'}`} data-version={version}>
          {sessions.map((s) => {
            const students = getBatchStudents(s.batch)
            const attendance = sessionAttendance(s, students)
            const exp = defaultExperiment(s, students)
            const entered = marksProgress(exp, students)
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onPick(s)}
                className={`group text-left bg-paper border transition-colors cursor-pointer ${
                  highlight ? 'p-5 border-rule-strong hover:border-pine' : 'p-4 border-rule hover:border-rule-strong'
                }`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span>
                    <span className="block font-mono text-[10.5px] text-ink-faint">
                      {highlight ? '' : `${formatShortDate(s.date)} · `}
                      {s.batch.start}–{s.batch.end} · {s.batch.lab}
                    </span>
                    <span className={`block mt-1 font-serif leading-tight text-ink group-hover:text-pine transition-colors ${highlight ? 'text-[24px]' : 'text-[19px]'}`}>
                      {s.batch.id}
                    </span>
                  </span>
                  <ArrowRightIcon className="w-4 h-4 mt-1 text-ink-faint group-hover:text-pine group-hover:translate-x-0.5 transition-all" />
                </span>
                <span className="mt-2 block text-[12.5px] leading-snug text-ink-muted">
                  {s.experimentNo ? `Exp ${s.experimentNo} · ` : ''}
                  {s.label}
                </span>
                <span className="mt-4 flex flex-wrap gap-2">
                  <span className={`px-1.5 py-0.5 border text-[10.5px] ${attendance ? 'border-good/35 text-good' : 'border-warn/40 text-warn'}`}>
                    {attendance ? 'Attendance recorded' : 'Attendance pending'}
                  </span>
                  <span className={`px-1.5 py-0.5 border text-[10.5px] ${entered === students.length ? 'border-good/35 text-good' : 'border-rule-strong text-ink-muted'}`}>
                    Exp {exp} marks {entered}/{students.length}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

function ModeCard({ active, title, status, done, onClick }: { active: boolean; title: string; status: string; done: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative text-left p-5 bg-paper border transition-colors cursor-pointer ${active ? 'border-pine' : 'border-rule hover:border-rule-strong'}`}
    >
      {active && <span className="absolute inset-x-0 top-0 h-[2px] bg-pine" aria-hidden="true" />}
      <span className="flex items-center justify-between gap-3">
        <span className={`font-serif text-[22px] ${active ? 'text-pine' : 'text-ink'}`}>{title}</span>
        {done && <CheckSealIcon className="w-4 h-4 text-good" />}
      </span>
      <span className={`mt-1 block text-[12.5px] ${done ? 'text-good' : 'text-ink-muted'}`}>{status}</span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Attendance                                                          */
/* ------------------------------------------------------------------ */

function AttendancePanel({ session, students, saved }: { session: LabSession; students: BatchStudent[]; saved: Record<string, boolean> | null }) {
  const [draft, setDraft] = useState<Record<string, boolean | undefined>>(() => ({ ...(saved ?? {}) }))
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const marked = students.filter((s) => draft[s.roll] !== undefined).length
  const present = students.filter((s) => draft[s.roll] === true).length
  const dirty = students.some((s) => draft[s.roll] !== saved?.[s.roll])

  const setAll = (value: boolean) => setDraft(Object.fromEntries(students.map((s) => [s.roll, value])))

  const save = () => {
    if (marked < students.length) {
      setError(`Mark every student before saving (${students.length - marked} left).`)
      return
    }
    setError(null)
    recordAttendance({
      sessionId: session.id,
      sessionLabel: `${session.batch.id} · ${formatDate(session.date)}`,
      batchId: session.batch.id,
      subject: PROFESSOR.subjectCode,
      by: ASSISTANT_STAFF,
      marks: Object.fromEntries(students.map((s) => [s.roll, !!draft[s.roll]])),
      previous: saved,
      names: Object.fromEntries(students.map((s) => [s.roll, s.name])),
    })
    setMessage(`Attendance saved · ${present} present, ${students.length - present} absent. Recorded in the audit trail.`)
  }

  return (
    <section className="reveal bg-paper border border-rule" aria-label="Attendance">
      <div className="px-6 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-[20px] text-ink">Take attendance</h3>
          <p className="font-mono text-[11px] text-ink-faint">
            {present} present · {marked - present} absent · {students.length - marked} unmarked
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setAll(true)} className="h-8 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer">
            Mark all present
          </button>
          <button type="button" onClick={() => setAll(false)} className="h-8 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer">
            Mark all absent
          </button>
          <button
            type="button"
            disabled={!saved}
            onClick={async () => {
              if (!saved) return
              // The spreadsheet writer is loaded only when an export is requested.
              const { exportSessionAttendance } = await import('../../lib/excel')
              await exportSessionAttendance({ session, students, attendance: saved, by: ASSISTANT_STAFF })
            }}
            title={saved ? 'Download this session’s attendance' : 'Save attendance first'}
            className="h-8 px-3 inline-flex items-center gap-1.5 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            Export .xlsx
          </button>
        </div>
      </div>

      <ul className="divide-y divide-rule">
        {students.map((s) => {
          const value = draft[s.roll]
          return (
            <li key={s.roll} className={`px-6 py-2.5 flex items-center gap-4 ${value === false ? 'bg-bad/[0.06]' : ''}`}>
              <span className="w-[86px] shrink-0 font-mono text-[12px] text-ink-faint">{s.roll}</span>
              <span className="flex-1 min-w-0 truncate text-[14px] text-ink">{s.name}</span>
              <span className="hidden sm:inline font-mono text-[11px] text-ink-faint w-14 text-right">{Math.round(s.percent)}%</span>
              <span className="flex border border-rule" role="radiogroup" aria-label={`${s.name} attendance`}>
                {[
                  { v: true, label: 'Present', on: 'bg-good text-paper' },
                  { v: false, label: 'Absent', on: 'bg-bad text-paper' },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    role="radio"
                    aria-checked={value === o.v}
                    onClick={() => setDraft((d) => ({ ...d, [s.roll]: o.v }))}
                    className={`h-8 px-3 text-[12px] transition-colors cursor-pointer ${value === o.v ? o.on : 'text-ink-muted hover:bg-well'}`}
                  >
                    {o.label}
                  </button>
                ))}
              </span>
            </li>
          )
        })}
      </ul>

      <div className="px-6 py-4 border-t border-rule flex flex-wrap items-center justify-between gap-3">
        <div className="text-[12.5px]">
          {error && <span className="text-oxide">{error}</span>}
          {!error && message && !dirty && <span className="text-good">{message}</span>}
          {!error && dirty && <span className="text-ink-muted">Unsaved changes</span>}
        </div>
        <button
          type="button"
          onClick={save}
          disabled={!dirty}
          className="h-10 px-5 bg-pine hover:bg-pine-hover text-pine-fg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
        >
          {saved ? 'Update attendance' : 'Save attendance'}
        </button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Marks                                                               */
/* ------------------------------------------------------------------ */

function MarksPanel({ session, students, initialExp }: { session: LabSession; students: BatchStudent[]; initialExp: number }) {
  const conducted = planProgress(session.batch).filter((p) => p.conducted)
  const [expNo, setExpNo] = useState(initialExp)
  const current = (s: BatchStudent) => s.experiments.find((e) => e.no === expNo)?.marks ?? null
  const initialDraft = () => Object.fromEntries(students.map((s) => [s.roll, current(s)?.toString() ?? '']))
  const [draft, setDraft] = useState<Record<string, string>>(initialDraft)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setDraft(initialDraft())
    setReason('')
    setError(null)
    setMessage(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expNo])

  const expSession = sessionsForBatch(session.batch).find((x) => x.experimentNo === expNo)
  const expAttendance = expSession ? sessionAttendance(expSession, students) : null

  const rows = students.map((s) => {
    const raw = draft[s.roll]?.trim() ?? ''
    const value = raw === '' ? null : Number(raw)
    const valid = value === null || (Number.isInteger(value) && value >= 0 && value <= MAX_MARKS)
    const previous = current(s)
    return { s, raw, value, valid, previous, changed: value !== previous && !(value === null && previous === null) }
  })
  const invalid = rows.filter((r) => !r.valid)
  const changed = rows.filter((r) => r.valid && r.changed && r.value !== null)
  const corrections = changed.filter((r) => r.previous !== null)
  const clearing = rows.filter((r) => r.valid && r.value === null && r.previous !== null)
  const entered = rows.filter((r) => r.previous !== null).length

  const save = () => {
    if (invalid.length) {
      setError(`Marks must be whole numbers from 0 to ${MAX_MARKS}. Check ${invalid.length} entr${invalid.length === 1 ? 'y' : 'ies'}.`)
      return
    }
    if (clearing.length) {
      setError('Recorded marks cannot be removed. Enter the corrected value instead.')
      return
    }
    if (corrections.length && !reason.trim()) {
      setError(`Give a reason for changing ${corrections.length} recorded mark${corrections.length === 1 ? '' : 's'}.`)
      return
    }
    setError(null)
    saveMarks({
      batchId: session.batch.id,
      subject: PROFESSOR.subjectCode,
      expNo,
      by: ASSISTANT_STAFF,
      entries: changed.map((r) => ({ roll: r.s.roll, name: r.s.name, marks: r.value as number, previous: r.previous })),
      reason: reason.trim() || undefined,
    })
    setMessage(
      `${changed.length} mark${changed.length === 1 ? '' : 's'} saved for Experiment ${expNo}${corrections.length ? ` (${corrections.length} correction${corrections.length === 1 ? '' : 's'})` : ''}. Recorded in the audit trail.`,
    )
    setReason('')
  }

  return (
    <section className="reveal bg-paper border border-rule" aria-label="Marks entry">
      <div className="px-6 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-[20px] text-ink">Enter marks</h3>
          <p className="font-mono text-[11px] text-ink-faint">
            {entered} of {students.length} entered · out of {MAX_MARKS} · as certified in the journal
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-[12px] text-ink-muted">
            Experiment
            <select
              value={expNo}
              onChange={(e) => setExpNo(Number(e.target.value))}
              className="h-8 max-w-[260px] px-2 bg-paper border border-rule text-[12.5px] text-ink focus:outline-none focus:border-pine cursor-pointer"
            >
              {conducted.map((p) => (
                <option key={p.no} value={p.no}>
                  Exp {p.no} · {p.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={async () => {
              const { exportMarksRegister } = await import('../../lib/excel')
              await exportMarksRegister({ batch: session.batch, students, conducted: conducted.length })
            }}
            className="h-8 px-3 inline-flex items-center gap-1.5 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            Export register .xlsx
          </button>
        </div>
      </div>

      <div className="hidden sm:grid grid-cols-[96px_1fr_90px_150px_100px] gap-4 px-6 py-2.5 border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
        <span>Roll no.</span>
        <span>Student</span>
        <span>On {expSession ? formatShortDate(expSession.date) : '—'}</span>
        <span>Recorded</span>
        <span className="text-right">Marks</span>
      </div>
      <ul className="divide-y divide-rule">
        {rows.map(({ s, raw, valid, previous, changed: isChanged }) => {
          const wasPresent = expAttendance ? expAttendance[s.roll] : undefined
          const entry = s.experiments.find((e) => e.no === expNo)
          return (
            <li
              key={s.roll}
              className={`px-6 py-2.5 grid grid-cols-[1fr_100px] sm:grid-cols-[96px_1fr_90px_150px_100px] gap-x-4 gap-y-1 items-center ${
                isChanged && valid ? 'bg-pine-tint/50' : ''
              }`}
            >
              <span className="hidden sm:block font-mono text-[12px] text-ink-faint">{s.roll}</span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] text-ink">{s.name}</span>
                <span className="sm:hidden block font-mono text-[10.5px] text-ink-faint">
                  {s.roll} · {previous !== null ? `Recorded ${previous}` : 'Not entered'}
                </span>
              </span>
              <span className="hidden sm:block text-[11.5px]">
                {wasPresent === undefined ? (
                  <span className="text-ink-faint">—</span>
                ) : wasPresent ? (
                  <span className="text-good">Present</span>
                ) : (
                  <span className="text-bad">Absent</span>
                )}
              </span>
              <span className="hidden sm:block font-mono text-[11px] text-ink-muted">
                {previous !== null && entry?.enteredOn ? `${previous} · ${formatShortDate(entry.enteredOn)}` : <span className="text-warn">Not entered</span>}
              </span>
              <span className="flex justify-end">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_MARKS}
                  value={raw}
                  onChange={(e) => setDraft((d) => ({ ...d, [s.roll]: e.target.value }))}
                  aria-label={`Marks for ${s.name}`}
                  placeholder="—"
                  className={`h-9 w-[84px] px-2.5 text-right bg-canvas/60 border font-mono text-[14px] text-ink focus:outline-none focus:bg-paper ${
                    valid ? 'border-rule-strong/80 focus:border-pine' : 'border-oxide text-oxide'
                  }`}
                />
              </span>
            </li>
          )
        })}
      </ul>

      <div className="px-6 py-4 border-t border-rule space-y-3">
        {corrections.length > 0 && (
          <label className="block">
            <span className="block font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint mb-1.5">
              Reason for changing {corrections.length} recorded mark{corrections.length === 1 ? '' : 's'}
            </span>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Re-certified by the professor after viva"
              className="w-full h-10 px-3 bg-canvas/60 border border-rule-strong/80 text-[13px] text-ink placeholder:text-ink-faint/70 focus:outline-none focus:bg-paper focus:border-pine"
            />
          </label>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[12.5px]">
            {error && <span className="text-oxide">{error}</span>}
            {!error && changed.length > 0 && <span className="text-ink-muted">{changed.length} unsaved change{changed.length === 1 ? '' : 's'}</span>}
            {!error && changed.length === 0 && message && <span className="text-good">{message}</span>}
            {!error && changed.length === 0 && !message && (
              <span className="text-ink-faint">Every change is logged with your name, the time, and the old and new value.</span>
            )}
          </div>
          <button
            type="button"
            onClick={save}
            disabled={changed.length === 0 && invalid.length === 0 && clearing.length === 0}
            className="h-10 px-5 bg-pine hover:bg-pine-hover text-pine-fg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            Save marks
          </button>
        </div>
      </div>
    </section>
  )
}
