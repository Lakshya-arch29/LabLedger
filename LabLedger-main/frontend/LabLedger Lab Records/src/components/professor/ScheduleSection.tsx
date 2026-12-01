import { useMemo, useState } from 'react'
import {
  BATCHES,
  PROFESSOR,
  TERM_RANGE,
  planProgress,
  sessionsInWeek,
  startOfWeek,
  type Batch,
  type LabSession,
} from '../../data/professor'
import { TODAY, addDays, formatDate, formatShortDate, isOnOrBefore } from '../../lib/dates'
import { ArrowLeftIcon, ArrowRightIcon } from '../RoleIcons'

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

function sessionState(session: LabSession) {
  if (sameDay(session.date, TODAY)) return { label: 'Today', tone: 'text-pine border-pine/40 bg-pine-tint' }
  if (isOnOrBefore(session.date, TODAY)) return { label: 'Conducted', tone: 'text-ink-muted border-rule bg-transparent' }
  return { label: 'Upcoming', tone: 'text-ink border-rule-strong bg-transparent' }
}

function weekLabel(weekStart: Date) {
  const end = addDays(weekStart, 5)
  return `${formatShortDate(weekStart)} – ${formatDate(end)}`
}

type Viewer = 'professor' | 'assistant'

interface ScheduleSectionProps {
  batches?: Batch[]
  viewer?: Viewer
  /** Shown on held sessions, e.g. to open attendance and marks entry */
  onOpenSession?: (session: LabSession) => void
}

export default function ScheduleSection({ batches = BATCHES, viewer = 'professor', onOpenSession }: ScheduleSectionProps) {
  const weekSessions = (start: Date) => sessionsInWeek(start, batches)
  const thisWeek = startOfWeek(TODAY)
  const initialWeek = thisWeek > TERM_RANGE.end ? TERM_RANGE.end : thisWeek < TERM_RANGE.start ? TERM_RANGE.start : thisWeek
  const [weekStart, setWeekStart] = useState(initialWeek)
  const sessions = useMemo(() => weekSessions(weekStart), [weekStart, batches])
  const [selectedId, setSelectedId] = useState<string | null>(
    () => (weekSessions(initialWeek).find((s) => !isOnOrBefore(s.date, addDays(TODAY, -1))) ?? weekSessions(initialWeek)[0])?.id ?? null,
  )
  const selected = sessions.find((s) => s.id === selectedId) ?? null

  const canPrev = weekStart > TERM_RANGE.start
  const canNext = weekStart < TERM_RANGE.end
  const goWeek = (delta: number) => {
    const next = addDays(weekStart, delta * 7)
    setWeekStart(next)
    setSelectedId(weekSessions(next)[0]?.id ?? null)
  }

  return (
    <div className="space-y-6">
      {/* Week navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goWeek(-1)}
            disabled={!canPrev}
            aria-label="Previous week"
            className="h-9 w-9 flex items-center justify-center border border-rule bg-paper text-ink-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
          </button>
          <div className="min-w-[210px] text-center">
            <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Week of</p>
            <p className="text-[14px] font-medium text-ink">{weekLabel(weekStart)}</p>
          </div>
          <button
            type="button"
            onClick={() => goWeek(1)}
            disabled={!canNext}
            aria-label="Next week"
            className="h-9 w-9 flex items-center justify-center border border-rule bg-paper text-ink-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default"
          >
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
          {weekStart.getTime() !== initialWeek.getTime() && (
            <button
              type="button"
              onClick={() => {
                setWeekStart(initialWeek)
                setSelectedId(weekSessions(initialWeek)[0]?.id ?? null)
              }}
              className="ml-2 h-9 px-3 border border-rule bg-paper text-[12px] text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              This week
            </button>
          )}
        </div>
        <p className="font-mono text-[11px] text-ink-faint">
          {sessions.length} session{sessions.length === 1 ? '' : 's'} · {PROFESSOR.subjectCode} practicals
        </p>
      </div>

      {/* Week grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 border-t border-l border-rule bg-paper">
        {DAY_NAMES.map((dayName, i) => {
          const day = addDays(weekStart, i)
          const daySessions = sessions.filter((s) => sameDay(s.date, day))
          const isToday = sameDay(day, TODAY)
          return (
            <div key={dayName} className={`border-r border-b border-rule min-h-[180px] flex flex-col ${isToday ? 'bg-pine-tint/40' : ''}`}>
              <div className="px-3 py-2.5 border-b border-rule flex items-baseline justify-between">
                <span className={`font-mono text-[10.5px] tracking-[0.1em] uppercase ${isToday ? 'text-pine' : 'text-ink-faint'}`}>{dayName}</span>
                <span className={`text-[13px] ${isToday ? 'text-pine font-medium' : 'text-ink-muted'}`}>
                  {day.getDate()} {day.toLocaleDateString('en-GB', { month: 'short' })}
                </span>
              </div>
              <div className="p-2 flex-1 flex flex-col gap-2">
                {daySessions.length === 0 && <p className="m-auto text-[11.5px] text-ink-faint">No sessions</p>}
                {daySessions.map((s) => {
                  const active = s.id === selectedId
                  const state = sessionState(s)
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedId(s.id)}
                      aria-pressed={active}
                      className={`text-left p-2.5 border transition-colors cursor-pointer ${
                        active ? 'border-pine bg-paper shadow-[inset_3px_0_0_var(--ll-accent)]' : 'border-rule bg-canvas/50 hover:border-rule-strong'
                      }`}
                    >
                      <span className="block font-mono text-[10.5px] text-ink-faint">
                        {s.batch.start}–{s.batch.end}
                      </span>
                      <span className="mt-1 block text-[13.5px] font-medium text-ink">{s.batch.id}</span>
                      <span className="block text-[11.5px] text-ink-muted">{PROFESSOR.subjectCode}</span>
                      <span className="block text-[11.5px] text-ink-muted">{s.batch.lab}</span>
                      <span className="mt-2 block text-[11.5px] leading-snug text-ink">
                        {s.experimentNo ? `Exp ${String(s.experimentNo).padStart(2, '0')} · ` : ''}
                        <span className={s.experimentNo ? '' : 'text-ink-muted'}>{s.label}</span>
                      </span>
                      <span className="mt-2 block text-[10.5px] text-ink-faint">
                        {viewer === 'assistant' ? PROFESSOR.shortName : `Asst. ${s.batch.assistant.name}`}
                      </span>
                      <span className={`mt-2 inline-block px-1.5 py-px border text-[10px] ${state.tone}`}>{state.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {selected ? <SessionDetail key={selected.id} session={selected} viewer={viewer} onOpenSession={onOpenSession} /> : null}
    </div>
  )
}

function SessionDetail({
  session,
  viewer,
  onOpenSession,
}: {
  session: LabSession
  viewer: Viewer
  onOpenSession?: (session: LabSession) => void
}) {
  const plan = planProgress(session.batch)
  const conducted = plan.filter((p) => p.conducted)
  const remaining = plan.filter((p) => !p.conducted)
  const state = sessionState(session)

  return (
    <section className="reveal bg-paper border border-rule" aria-label="Session details">
      <div className="px-6 py-5 border-b border-rule grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
            {session.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h2 className="mt-1 font-serif text-[26px] leading-tight text-ink">
            {session.batch.id} · {PROFESSOR.subjectName}
          </h2>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            {session.experimentNo ? (
              <>
                <span className="text-ink">Experiment {session.experimentNo}:</span> {session.label}
              </>
            ) : (
              session.label
            )}
          </p>
        </div>
        <div className="justify-self-start md:justify-self-end flex flex-wrap items-center gap-3">
          <span className={`px-2 py-0.5 border text-[11px] ${state.tone}`}>{state.label}</span>
          {onOpenSession && isOnOrBefore(session.date, TODAY) && (
            <button
              type="button"
              onClick={() => onOpenSession(session)}
              className="h-9 px-4 inline-flex items-center gap-2 bg-pine hover:bg-pine-hover text-pine-fg text-[12.5px] font-medium transition-colors cursor-pointer"
            >
              Attendance &amp; marks
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 border-b border-rule">
        {[
          { label: 'Time', value: `${session.batch.start} – ${session.batch.end}`, mono: true },
          { label: 'Lab', value: session.batch.lab },
          viewer === 'assistant'
            ? { label: 'Professor', value: PROFESSOR.shortName, note: PROFESSOR.facultyId }
            : { label: 'Assistant', value: session.batch.assistant.name, note: session.batch.assistant.id },
          { label: 'Plan progress', value: `${conducted.length} of ${plan.length} conducted` },
        ].map((f, i) => (
          <div key={f.label} className={`px-6 py-4 border-rule ${i % 2 === 0 ? 'border-r' : 'md:border-r'} ${i < 2 ? 'max-md:border-b' : ''} ${i === 3 ? 'md:border-r-0' : ''}`}>
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{f.label}</dt>
            <dd className={`mt-1 text-ink ${f.mono ? 'font-mono text-[13.5px]' : 'text-[14px]'}`}>{f.value}</dd>
            {f.note && <dd className="font-mono text-[10.5px] text-ink-faint">{f.note}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid md:grid-cols-2">
        <ExperimentColumn title="Conducted" count={conducted.length} items={conducted} highlight={session.experimentNo} done />
        <ExperimentColumn title="Remaining" count={remaining.length} items={remaining} highlight={session.experimentNo} done={false} />
      </div>
    </section>
  )
}

function ExperimentColumn({
  title,
  count,
  items,
  highlight,
  done,
}: {
  title: string
  count: number
  items: ReturnType<typeof planProgress>
  highlight: number | null
  done: boolean
}) {
  return (
    <div className={`${done ? 'md:border-r max-md:border-b' : ''} border-rule`}>
      <div className="px-6 pt-5 pb-3 flex items-baseline justify-between">
        <h3 className="font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">{title}</h3>
        <span className={`font-serif text-[22px] leading-none ${done ? 'text-good' : count ? 'text-warn' : 'text-ink-faint'}`}>{count}</span>
      </div>
      {items.length === 0 ? (
        <p className="px-6 pb-6 text-[13px] text-ink-faint">{done ? 'Nothing conducted yet.' : 'All experiments conducted.'}</p>
      ) : (
        <ol className="pb-3">
          {items.map((p) => {
            const isThis = p.no === highlight
            return (
              <li key={p.no} className={`px-6 py-2.5 flex items-baseline gap-3 ${isThis ? 'bg-pine-tint/70' : ''}`}>
                <span className={`w-6 shrink-0 font-mono text-[11.5px] ${isThis ? 'text-pine' : 'text-ink-faint'}`}>{String(p.no).padStart(2, '0')}</span>
                <span className={`flex-1 text-[13px] leading-snug ${done ? 'text-ink' : 'text-ink-muted'}`}>
                  {p.name}
                  {isThis && <span className="block mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-pine">This session</span>}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-ink-faint whitespace-nowrap">
                  {done ? formatShortDate(p.date) : `Planned ${formatShortDate(p.date)}`}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
