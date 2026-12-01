import { BATCHES } from '../../data/professor'
import { SUBJECT_PLANS, EXPERIMENTS_PER_SUBJECT } from '../../data/experiments'
import { assistantOverviews, conductedCount, departmentTotals } from '../../data/hod'
import { useLedgerVersion } from '../../data/ledgerStore'
import { formatDate } from '../../lib/dates'

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function Heading({ children }: { children: string }) {
  return <h2 className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">{children}</h2>
}

export function OverviewSection() {
  useLedgerVersion()
  const t = departmentTotals()
  const cards = [
    { label: 'Batches', value: String(t.batches) },
    { label: 'Students', value: String(t.students) },
    { label: 'Avg attendance', value: `${Math.round(t.avgAttendance)}%` },
    { label: 'Below 60%', value: String(t.low), tone: t.low ? 'text-bad' : 'text-good' },
    { label: 'Behind on marks', value: String(t.behind), tone: t.behind ? 'text-warn' : 'text-good' },
    { label: 'Subjects', value: String(t.subjects) },
    { label: 'Faculty', value: String(t.faculty) },
    { label: 'Labs', value: String(t.labs) },
  ]
  return (
    <dl className="grid grid-cols-2 md:grid-cols-4 border border-rule bg-paper divide-x divide-y divide-rule [&>div]:-ml-px [&>div]:-mt-px">
      {cards.map((c) => (
        <div key={c.label} className="px-5 py-5">
          <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{c.label}</dt>
          <dd className={`mt-1.5 font-serif text-[34px] leading-none ${c.tone ?? 'text-ink'}`}>{c.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function DepartmentSection() {
  useLedgerVersion()
  const assistants = assistantOverviews()
  return (
    <div className="space-y-10">
      <section aria-label="Subjects and faculty">
        <Heading>Subjects and teachers</Heading>
        <div className="bg-paper border border-rule overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
                <th className="px-5 py-2.5 font-normal">Subject</th>
                <th className="px-3 py-2.5 font-normal">Teacher</th>
                <th className="px-3 py-2.5 font-normal">Lab · assistant</th>
                <th className="px-3 py-2.5 font-normal">Started</th>
                <th className="px-5 py-2.5 font-normal text-right">Experiments done</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {SUBJECT_PLANS.map((p) => {
                const done = conductedCount(p.firstSession, p.intervalDays, EXPERIMENTS_PER_SUBJECT)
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
                    <td className="px-3 py-3">
                      <span className="block text-ink">{p.lab}</span>
                      <span className="font-mono text-[11px] text-ink-faint">{p.assistant.name}</span>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-ink-muted">{formatDate(p.firstSession)}</td>
                    <td className="px-5 py-3 text-right font-mono text-[13px] text-ink">
                      {done}/{EXPERIMENTS_PER_SUBJECT}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Batch allocation">
        <Heading>Batches, labs and assistants</Heading>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {BATCHES.map((b) => (
            <div key={b.id} className="bg-paper border border-rule p-4">
              <p className="font-serif text-[22px] leading-none text-ink">{b.id}</p>
              <p className="mt-2 font-mono text-[11px] text-ink-faint">
                {WEEKDAY[b.weekday]} {b.start}–{b.end} · {b.lab}
              </p>
              <p className="mt-2 text-[12.5px] text-ink-muted">
                Assistant {b.assistant.name} ({b.assistant.id}) · Teacher {SUBJECT_PLANS.find((p) => p.code === 'DBMS')!.professor.name}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Lab assistants">
        <Heading>Lab assistants and batch clock-ins</Heading>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {assistants.map((a) => {
            const pct = a.held ? Math.round((a.recorded / a.held) * 100) : 100
            return (
              <article key={a.staff.id} className="bg-paper border border-rule p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-[22px] leading-tight text-ink">{a.staff.name}</h3>
                    <p className="font-mono text-[11px] text-ink-faint">{a.staff.id}</p>
                  </div>
                  {a.todayBatches.length > 0 ? (
                    <span className="px-1.5 py-0.5 border border-good/35 text-good text-[11px]">
                      On duty today · {a.todayBatches.map((b) => b.id).join(', ')}
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 border border-rule text-ink-faint text-[11px]">No batch today</span>
                  )}
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-3">
                  <div>
                    <dt className="font-mono text-[9.5px] tracking-[0.1em] uppercase text-ink-faint">Sessions run</dt>
                    <dd className="mt-0.5 font-mono text-[14px] text-ink">
                      {a.recorded}/{a.held}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] tracking-[0.1em] uppercase text-ink-faint">Attendance filed</dt>
                    <dd className={`mt-0.5 font-mono text-[14px] ${pct === 100 ? 'text-good' : 'text-warn'}`}>{pct}%</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9.5px] tracking-[0.1em] uppercase text-ink-faint">Marks overdue</dt>
                    <dd className={`mt-0.5 font-mono text-[14px] ${a.overdueMarks ? 'text-warn' : 'text-good'}`}>{a.overdueMarks}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-[12.5px] text-ink-muted">
                  <span className="text-ink-faint">Labs:</span> {a.labs.join(', ')}
                </p>
                <p className="mt-1 text-[12.5px] text-ink-muted">
                  <span className="text-ink-faint">Batches:</span> {a.batches.length ? a.batches.map((b) => b.id).join(', ') : 'None assigned'}
                  {a.subjects.length > 0 && <> · <span className="text-ink-faint">Subjects:</span> {a.subjects.join(', ')}</>}
                </p>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
