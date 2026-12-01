import { useEffect, useRef } from 'react'
import {
  attendanceStatus,
  sessionsFor,
  type ActiveMonth,
  type SubjectAttendance,
} from '../../data/student'
import { TODAY, formatShortDate } from '../../lib/dates'
import { ArrowLeftIcon, ArrowRightIcon } from '../RoleIcons'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const STATUS_TEXT = { good: 'text-good', warn: 'text-warn', bad: 'text-bad' } as const

interface AttendanceCalendarProps {
  subject: SubjectAttendance
  month: ActiveMonth
  months: ActiveMonth[]
  onMonthChange: (month: ActiveMonth) => void
  onClose: () => void
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export default function AttendanceCalendar({ subject, month, months, onMonthChange, onClose }: AttendanceCalendarProps) {
  const ref = useRef<HTMLElement>(null)
  const sessions = sessionsFor(subject, month.id)
  const held = sessions.filter((s) => s.held)
  const present = held.filter((s) => s.present).length
  const absentDays = held.filter((s) => !s.present)
  const upcoming = sessions.length - held.length
  const percent = held.length ? (present / held.length) * 100 : 0

  const index = months.findIndex((m) => m.id === month.id)
  const prev = months[index - 1]
  const next = months[index + 1]

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [subject.code])

  // Monday-first grid
  const first = new Date(month.year, month.month, 1)
  const daysInMonth = new Date(month.year, month.month + 1, 0).getDate()
  const leading = (first.getDay() + 6) % 7
  const cells: (Date | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.year, month.month, i + 1)),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <section
      ref={ref}
      aria-label={`${subject.code} attendance calendar`}
      className="reveal scroll-mt-24 bg-paper border border-rule"
    >
      {/* Header */}
      <div className="px-5 sm:px-6 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Day-by-day · {subject.code}</p>
          <h3 className="mt-1 font-serif text-[22px] leading-tight text-ink">{subject.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => prev && onMonthChange(prev)}
            disabled={!prev}
            aria-label="Previous month"
            className="h-8 w-8 flex items-center justify-center border border-rule text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default disabled:hover:bg-transparent"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[132px] text-center text-[13.5px] font-medium text-ink">{month.full}</span>
          <button
            type="button"
            onClick={() => next && onMonthChange(next)}
            disabled={!next}
            aria-label="Next month"
            className="h-8 w-8 flex items-center justify-center border border-rule text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default disabled:hover:bg-transparent"
          >
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 h-8 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px]">
        {/* Calendar grid */}
        <div className="p-4 sm:p-6 lg:border-r border-rule">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2">
            {WEEKDAYS.map((d) => (
              <span key={d} className="text-center font-mono text-[10px] tracking-[0.1em] uppercase text-ink-faint">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {cells.map((date, i) => {
              if (!date) return <span key={`empty-${i}`} aria-hidden="true" />
              const session = sessions.find((s) => sameDay(s.date, date))
              const isToday = sameDay(date, TODAY)
              const isSunday = date.getDay() === 0
              let tone = 'border-transparent text-ink-faint'
              let mark: string | null = null
              let label = formatShortDate(date)
              if (session && session.held && session.present) {
                tone = 'border-good/45 bg-good/15 text-ink'
                mark = 'Present'
                label += ': present'
              } else if (session && session.held) {
                tone = 'border-bad/45 bg-bad/15 text-ink'
                mark = 'Absent'
                label += ': absent'
              } else if (session) {
                tone = 'border-dashed border-rule-strong text-ink-muted'
                mark = 'Upcoming'
                label += ': upcoming session'
              } else if (!isSunday) {
                tone = 'border-transparent text-ink-muted'
              }
              return (
                <div
                  key={date.toISOString()}
                  aria-label={label}
                  className={`relative aspect-square sm:aspect-[5/4] border p-1.5 sm:p-2 flex flex-col justify-between ${tone} ${
                    isToday ? 'ring-1 ring-ink/60 ring-offset-1 ring-offset-paper' : ''
                  }`}
                >
                  <span className="font-mono text-[11.5px] sm:text-[12.5px] leading-none">{date.getDate()}</span>
                  {mark && (
                    <>
                      <span
                        className={`sm:hidden self-end w-1.5 h-1.5 rounded-full ${
                          mark === 'Present' ? 'bg-good' : mark === 'Absent' ? 'bg-bad' : 'border border-rule-strong'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`hidden sm:block text-[10.5px] leading-none ${
                          mark === 'Present' ? 'text-good' : mark === 'Absent' ? 'text-bad' : 'text-ink-faint'
                        }`}
                      >
                        {mark}
                      </span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-ink-muted">
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 border border-good/45 bg-good/15" aria-hidden="true" /> Present
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 border border-bad/45 bg-bad/15" aria-hidden="true" /> Absent
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 border border-dashed border-rule-strong" aria-hidden="true" /> Upcoming
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 border border-ink/60" aria-hidden="true" /> Today
            </li>
          </ul>
        </div>

        {/* Month summary */}
        <dl className="p-5 sm:p-6 border-t lg:border-t-0 border-rule grid grid-cols-3 lg:grid-cols-1 gap-5 content-start">
          <div>
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">This month</dt>
            <dd className={`mt-1.5 font-serif text-[34px] leading-none ${held.length ? STATUS_TEXT[attendanceStatus(percent)] : 'text-ink-faint'}`}>
              {held.length ? `${Math.round(percent)}%` : '—'}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Present</dt>
            <dd className="mt-1.5 font-serif text-[24px] leading-none text-ink">
              {present}
              <span className="text-[14px] text-ink-faint"> / {held.length}</span>
            </dd>
            {upcoming > 0 && <dd className="mt-1 text-[11.5px] text-ink-faint">{upcoming} more scheduled</dd>}
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Absent on</dt>
            <dd className="mt-1.5 text-[13px] leading-relaxed text-ink">
              {absentDays.length ? absentDays.map((s) => formatShortDate(s.date)).join(', ') : 'No absences'}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
