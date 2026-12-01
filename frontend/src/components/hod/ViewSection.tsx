import { useMemo, useState } from 'react'
import { BATCHES, PLAN_EXPERIMENTS, getBatchStudents, planProgress, sessionsForBatch, type Batch, type BatchStudent } from '../../data/professor'
import { SUBJECT_PLANS } from '../../data/experiments'
import { attendanceStatus } from '../../data/student'
import { useLedgerVersion } from '../../data/ledgerStore'
import { SEMESTER_YEAR, formatDayMonth } from '../../lib/dates'
import { AlertIcon } from '../RoleIcons'
import { StudentDrawer } from '../professor/ClassesSection'

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((label, i) => ({ id: 6 + i, label }))
const TONE = {
  good: { text: 'text-good', bar: 'bg-good' },
  warn: { text: 'text-warn', bar: 'bg-warn' },
  bad: { text: 'text-bad', bar: 'bg-bad' },
}

function Label({ children }: { children: string }) {
  return <h2 className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">{children}</h2>
}

export default function ViewSection() {
  useLedgerVersion()
  const [batchId, setBatchId] = useState<string | null>(null)
  const batch = BATCHES.find((b) => b.id === batchId)
  if (batch) return <BatchDetail key={batch.id} batch={batch} onBack={() => setBatchId(null)} />

  return (
    <div>
      <Label>All batches · select one to open</Label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {BATCHES.map((b) => {
          const students = getBatchStudents(b)
          const avg = students.reduce((s, x) => s + x.percent, 0) / students.length
          const behind = students.filter((s) => s.pending > 0).length
          const low = students.filter((s) => s.percent < 60).length
          const prof = SUBJECT_PLANS.find((p) => p.code === 'DBMS')!.professor
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setBatchId(b.id)}
              className="text-left p-5 bg-paper border border-rule hover:border-pine transition-colors cursor-pointer"
            >
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block font-serif text-[26px] leading-none text-ink">{b.id}</span>
                  <span className="block mt-2 font-mono text-[11px] text-ink-faint">
                    {WEEKDAY[b.weekday]} {b.start}–{b.end} · {b.lab}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-pine">Open →</span>
              </span>
              <span className="mt-3 block text-[12.5px] text-ink-muted">
                {prof.name} · Asst. {b.assistant.name}
              </span>
              <span className="mt-4 grid grid-cols-4 gap-2">
                <Stat label="Students" value={String(students.length)} />
                <Stat label="Avg att." value={`${Math.round(avg)}%`} tone={TONE[attendanceStatus(avg)].text} />
                <Stat label="Behind" value={String(behind)} tone={behind ? 'text-warn' : 'text-good'} />
                <Stat label="Below 60%" value={String(low)} tone={low ? 'text-bad' : 'text-good'} />
              </span>
            </button>
          )
        })}
      </div>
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

function BatchDetail({ batch, onBack }: { batch: Batch; onBack: () => void }) {
  const [month, setMonth] = useState<number | 'all'>(new Date().getMonth() >= 6 ? new Date().getMonth() : 'all')
  const [openRoll, setOpenRoll] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const students = getBatchStudents(batch)
  const sessions = useMemo(() => sessionsForBatch(batch), [batch])

  // Sessions (with recorded attendance) that fall in the chosen month.
  const monthSessions = sessions.filter(
    (s) => (month === 'all' || s.date.getMonth() === month) && students.some((st) => s.id in st.presence),
  )
  const rows = students.map((st) => {
    const held = monthSessions.length
    const attended = monthSessions.filter((s) => st.presence[s.id]).length
    return { st, held, attended, pct: held ? (attended / held) * 100 : 0 }
  })
  const present = (id: string) => students.filter((st) => st.presence[id]).length
  const avg = rows.length && monthSessions.length ? rows.reduce((s, r) => s + r.pct, 0) / rows.length : null
  const behind = students.filter((s) => s.pending > 0).sort((a, b) => b.pending - a.pending)
  const lowRows = rows.filter((r) => r.held > 0 && r.pct < 60)
  const q = query.trim().toLowerCase()
  const list = rows.filter((r) => !q || r.st.name.toLowerCase().includes(q) || r.st.roll.toLowerCase().includes(q))
  const openStudent = students.find((s) => s.roll === openRoll) ?? null
  const progress = planProgress(batch)
  const conducted = progress.filter((p) => p.conducted).length

  return (
    <div className="space-y-8 reveal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="h-9 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer">
          ← All batches
        </button>
        <p className="font-mono text-[11px] text-ink-faint">
          {WEEKDAY[batch.weekday]} {batch.start}–{batch.end} · {students.length} students · {conducted}/{PLAN_EXPERIMENTS.length} DBMS experiments conducted
        </p>
      </div>

      <section aria-label="Labs and staff">
        <Label>{`Labs, professors and assistants · ${batch.id}`}</Label>
        <div className="bg-paper border border-rule overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
                <th className="px-5 py-2.5 font-normal">Subject</th>
                <th className="px-3 py-2.5 font-normal">Professor</th>
                <th className="px-3 py-2.5 font-normal">Lab</th>
                <th className="px-5 py-2.5 font-normal">Lab assistant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {SUBJECT_PLANS.map((p) => {
                const own = p.code === 'DBMS'
                const lab = own ? batch.lab : p.lab
                const asst = own ? batch.assistant : p.assistant
                return (
                  <tr key={p.code}>
                    <td className="px-5 py-3">
                      <span className="block text-ink">{p.name}</span>
                      <span className="font-mono text-[11px] text-ink-faint">{p.code}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block text-ink">{p.professor.name}</span>
                      <span className="font-mono text-[11px] text-ink-faint">{p.professor.id}</span>
                    </td>
                    <td className="px-3 py-3 text-ink">{lab}</td>
                    <td className="px-5 py-3">
                      <span className="block text-ink">{asst.name}</span>
                      <span className="font-mono text-[11px] text-ink-faint">{asst.id}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Attendance by month" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Label>Attendance and records</Label>
          <div role="tablist" aria-label="Month" className="flex items-center border border-rule bg-paper p-0.5 -mt-3">
            {[{ id: 'all' as const, label: 'All' }, ...MONTHS].map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={month === m.id}
                onClick={() => setMonth(m.id)}
                className={`h-8 px-3 text-[12px] transition-colors cursor-pointer ${month === m.id ? 'bg-pine text-pine-fg font-medium' : 'text-ink-muted hover:text-ink hover:bg-well'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-2 md:grid-cols-4 bg-paper border border-rule divide-x divide-rule">
          <Card label="Sessions held" value={String(monthSessions.length)} />
          <Card label="Batch attendance" value={avg === null ? '—' : `${Math.round(avg)}%`} tone={avg === null ? '' : TONE[attendanceStatus(avg)].text} />
          <Card label="Below 60%" value={String(lowRows.length)} tone={lowRows.length ? 'text-bad' : 'text-good'} />
          <Card label="Behind on marks" value={String(behind.length)} tone={behind.length ? 'text-warn' : 'text-good'} />
        </dl>

        {monthSessions.length === 0 ? (
          <p className="px-6 py-8 text-center border border-dashed border-rule-strong text-[13px] text-ink-muted">
            No sessions with recorded attendance in {month === 'all' ? 'this term' : `${MONTHS.find((m) => m.id === month)?.label} ${SEMESTER_YEAR}`}.
          </p>
        ) : (
          <ul className="bg-paper border border-rule divide-y divide-rule">
            {monthSessions.map((s) => {
              const p = present(s.id)
              const pct = (p / students.length) * 100
              return (
                <li key={s.id} className="px-5 py-2.5 grid grid-cols-[72px_1fr_90px] md:grid-cols-[72px_1fr_1fr_90px] gap-4 items-center text-[13px]">
                  <span className="font-mono text-[12px] text-ink-muted">{formatDayMonth(s.date)}</span>
                  <span className="truncate text-ink-muted hidden md:block">{s.label}</span>
                  <span className="h-1.5 bg-well" aria-hidden="true">
                    <span className={`block h-full ${TONE[attendanceStatus(pct)].bar}`} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="text-right font-mono text-[12px] text-ink">
                    {p}/{students.length}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-label="Students behind">
        <Label>Students who are behind</Label>
        {behind.length === 0 ? (
          <p className="px-6 py-6 border border-good/35 bg-good/10 text-[13px] text-ink">Everyone in {batch.id} has marks entered for conducted experiments.</p>
        ) : (
          <ul className="bg-paper border border-rule divide-y divide-rule">
            {behind.map((st) => (
              <StudentRow key={st.roll} st={st} pct={st.percent} sub={`${st.attended}/${st.held} overall`} onOpen={() => setOpenRoll(st.roll)} badge={`${st.pending} behind`} />
            ))}
          </ul>
        )}
      </section>

      <section aria-label="All students">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Label>{`All students · attendance ${month === 'all' ? 'this term' : MONTHS.find((m) => m.id === month)?.label}`}</Label>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or roll no."
            aria-label="Search students"
            className="h-9 w-[220px] -mt-3 px-3 bg-canvas/60 border border-rule text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-pine"
          />
        </div>
        <ul className="bg-paper border border-rule divide-y divide-rule">
          {list.map((r) => (
            <StudentRow
              key={r.st.roll}
              st={r.st}
              pct={r.pct}
              empty={r.held === 0}
              sub={r.held ? `${r.attended}/${r.held} sessions` : 'No sessions'}
              onOpen={() => setOpenRoll(r.st.roll)}
              badge={r.st.pending ? `${r.st.pending} behind` : undefined}
            />
          ))}
          {list.length === 0 && <li className="px-6 py-8 text-center text-[13px] text-ink-muted">No students match.</li>}
        </ul>
      </section>

      {openStudent && <StudentDrawer student={openStudent} batch={batch} onClose={() => setOpenRoll(null)} />}
    </div>
  )
}

function Card({ label, value, tone = 'text-ink' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{label}</dt>
      <dd className={`mt-1.5 font-serif text-[30px] leading-none ${tone}`}>{value}</dd>
    </div>
  )
}

function StudentRow({
  st, pct, sub, onOpen, badge, empty,
}: { st: BatchStudent; pct: number; sub: string; onOpen: () => void; badge?: string; empty?: boolean }) {
  const low = !empty && pct < 60
  const tone = TONE[attendanceStatus(pct)]
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={`w-full text-left px-5 py-3 grid grid-cols-[1fr_auto] md:grid-cols-[100px_1fr_180px_110px] gap-x-4 items-center cursor-pointer transition-colors ${low ? 'bg-bad/[0.07] hover:bg-bad/[0.11]' : 'hover:bg-canvas/60'}`}
      >
        <span className="hidden md:block font-mono text-[12px] text-ink-muted">{st.roll}</span>
        <span className="min-w-0">
          <span className={`block text-[14px] truncate ${low ? 'text-bad font-medium' : 'text-ink'}`}>{st.name}</span>
          <span className="block font-mono text-[10.5px] text-ink-faint">
            <span className="md:hidden">{st.roll} · </span>
            {sub}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span className="hidden md:block flex-1 h-1.5 bg-well" aria-hidden="true">
            <span className={`block h-full ${tone.bar}`} style={{ width: `${empty ? 0 : pct}%` }} />
          </span>
          <span className={`w-11 text-right font-mono text-[13px] font-medium ${empty ? 'text-ink-faint' : tone.text}`}>{empty ? '—' : `${Math.round(pct)}%`}</span>
        </span>
        <span className="hidden md:block">
          {badge && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-warn/40 text-warn text-[11px]">
              <AlertIcon className="w-3 h-3" />
              {badge}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
