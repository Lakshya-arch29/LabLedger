import { useMemo, useState } from 'react'
import AttendanceCalendar from './AttendanceCalendar'
import {
  ATTENDANCE,
  attendanceStatus,
  getActiveMonths,
  totalsFor,
  type AttendanceStatus,
  type MonthId,
} from '../../data/student'
import { SEMESTER_YEAR } from '../../lib/dates'

const STATUS_STYLE: Record<AttendanceStatus, { bar: string; text: string; label: string }> = {
  good: { bar: 'bg-good', text: 'text-good', label: '75% and above' },
  warn: { bar: 'bg-warn', text: 'text-warn', label: '60% – 74%' },
  bad: { bar: 'bg-bad', text: 'text-bad', label: 'Below 60%' },
}

const GRID_LINES = [0, 25, 50, 100]

function formatPct(value: number) {
  return `${Math.round(value)}%`
}

export default function AttendanceSection() {
  const months = useMemo(() => getActiveMonths(), [])
  const [month, setMonth] = useState<MonthId | 'all'>('all')
  const [calendarCode, setCalendarCode] = useState<string | null>(null)
  // The day-by-day calendar needs a single month; it is not available for the whole semester.
  const calendarEnabled = month !== 'all'

  const selectMonth = (id: MonthId | 'all') => {
    setMonth(id)
    if (id === 'all') setCalendarCode(null)
  }
  const openCalendar = (code: string) => {
    if (!calendarEnabled) return
    setCalendarCode((current) => (current === code ? null : code))
  }
  const calendarSubject = calendarEnabled ? (ATTENDANCE.find((a) => a.code === calendarCode) ?? null) : null
  const calendarMonth = months.find((m) => m.id === month)

  const rows = useMemo(
    () =>
      ATTENDANCE.map((subject) => {
        const totals = totalsFor(subject, months, month)
        return { ...subject, ...totals, status: attendanceStatus(totals.percent) }
      }),
    [month, months],
  )

  const conducted = rows.reduce((s, r) => s + r.conducted, 0)
  const attended = rows.reduce((s, r) => s + r.attended, 0)
  const overall = conducted ? (attended / conducted) * 100 : 0
  const overallStatus = attendanceStatus(overall)
  const belowThreshold = rows.filter((r) => r.conducted > 0 && r.percent < 75).length
  const first = months[0]
  const last = months[months.length - 1]
  const current = months.find((m) => m.id === month)
  const periodLabel =
    month === 'all'
      ? `Semester III · ${first.label} – ${last.label} ${SEMESTER_YEAR}${last.toDate ? ' (to date)' : ''}`
      : `${current!.full}${current!.toDate ? ' (to date)' : ''}`

  return (
    <div className="space-y-6">
      {/* Month filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">
          Period · <span className="text-ink">{periodLabel}</span>
        </p>
        <div role="tablist" aria-label="Filter by month" className="flex items-center border border-rule bg-paper p-0.5 overflow-x-auto max-w-full">
          {[{ id: 'all' as const, label: 'Semester' }, ...months].map((m) => {
            const active = month === m.id
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectMonth(m.id)}
                className={`h-8 px-3 shrink-0 text-[12px] transition-colors cursor-pointer ${
                  active ? 'bg-pine text-pine-fg font-medium' : 'text-ink-muted hover:text-ink hover:bg-well'
                }`}
              >
                {m.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-paper border border-rule">
        <div className="px-6 py-5 border-b sm:border-b-0 sm:border-r border-rule">
          <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Overall attendance</p>
          <p className={`mt-2 font-serif text-[40px] leading-none ${STATUS_STYLE[overallStatus].text}`}>{formatPct(overall)}</p>
        </div>
        <div className="px-6 py-5 border-b sm:border-b-0 sm:border-r border-rule">
          <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Sessions attended</p>
          <p className="mt-2 font-serif text-[40px] leading-none text-ink">
            {attended}
            <span className="text-[20px] text-ink-faint"> / {conducted}</span>
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Subjects below 75%</p>
          <p className={`mt-2 font-serif text-[40px] leading-none ${belowThreshold ? 'text-bad' : 'text-good'}`}>
            {belowThreshold}
            <span className="text-[20px] text-ink-faint"> of {rows.length}</span>
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-paper border border-rule">
        <div className="px-6 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-[20px] text-ink">Subject-wise attendance</h3>
            <p className="mt-0.5 text-[12px] text-ink-faint">
              {calendarEnabled
                ? 'Select a bar to see the days you were present or absent.'
                : 'Choose a month above, then select a bar to see the days you were present or absent.'}
            </p>
          </div>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            {(Object.keys(STATUS_STYLE) as AttendanceStatus[]).map((k) => (
              <li key={k} className="flex items-center gap-2 text-[12px] text-ink-muted">
                <span className={`w-2.5 h-2.5 ${STATUS_STYLE[k].bar}`} aria-hidden="true" />
                {STATUS_STYLE[k].label}
              </li>
            ))}
          </ul>
        </div>

        <div className="px-4 sm:px-6 pt-8 pb-5">
          <div className="flex">
            {/* Y axis */}
            <div className="relative w-10 h-[280px] shrink-0 font-mono text-[10px] text-ink-faint">
              {[0, 25, 50, 75, 100].map((v) => (
                <span key={v} className="absolute right-2 leading-none" style={{ bottom: `calc(${v}% - 5px)` }}>
                  {v}
                </span>
              ))}
            </div>

            {/* Plot */}
            <div className="relative flex-1 h-[280px] mr-16 border-l border-b border-rule-strong">
              {GRID_LINES.map((v) => (
                <span key={v} className="absolute left-0 right-0 h-px bg-rule/70" style={{ bottom: `${v}%` }} aria-hidden="true" />
              ))}
              <span className="absolute left-0 right-0 border-t border-dashed border-good/70" style={{ bottom: '75%' }} aria-hidden="true">
                <span className="absolute left-full ml-2 -top-[7px] font-mono text-[10px] leading-none text-good whitespace-nowrap">75% min</span>
              </span>
              <span className="absolute left-0 right-0 border-t border-dashed border-warn/60" style={{ bottom: '60%' }} aria-hidden="true">
                <span className="absolute left-full ml-2 -top-[7px] font-mono text-[10px] leading-none text-warn">60%</span>
              </span>

              <div className="absolute inset-0 flex items-end justify-around px-2 sm:px-6">
                {rows.map((r) => {
                  const selected = calendarCode === r.code
                  const dimmed = calendarCode !== null && !selected
                  return (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => openCalendar(r.code)}
                      disabled={!calendarEnabled}
                      aria-pressed={calendarEnabled ? selected : undefined}
                      aria-label={`${r.code}: ${r.conducted ? formatPct(r.percent) : 'no sessions'} (${r.attended} of ${r.conducted})${calendarEnabled ? '. Show calendar' : ''}`}
                      title={calendarEnabled ? `${r.name} — click to see the days you attended` : r.name}
                      className={`group relative h-full flex-1 max-w-[72px] mx-1.5 sm:mx-3 flex items-end enabled:cursor-pointer cursor-default focus-visible:outline-none transition-opacity ${
                        dimmed ? 'opacity-35 hover:opacity-70' : 'opacity-100'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-[-6px] inset-y-0 transition-colors ${
                          selected ? 'bg-ink/[0.05]' : calendarEnabled ? 'group-hover:bg-ink/[0.03] group-focus-visible:bg-ink/[0.05]' : ''
                        }`}
                      />
                      <span
                        className={`relative block w-full ${STATUS_STYLE[r.status].bar} transition-[height] duration-500 ease-[cubic-bezier(0.3,0.7,0.2,1)] ${
                          selected ? 'outline-2 outline-offset-2 outline-ink/70 outline' : ''
                        }`}
                        style={{ height: `${r.percent}%` }}
                      >
                        <span className={`absolute left-1/2 -translate-x-1/2 -top-6 px-1 bg-paper font-mono text-[12px] font-medium leading-[18px] ${STATUS_STYLE[r.status].text}`}>
                          {r.conducted ? formatPct(r.percent) : '—'}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* X labels */}
          <div className="flex pl-10 pr-16">
            <div className="flex-1 flex justify-around px-2 sm:px-6">
              {rows.map((r) => (
                <div key={r.code} className={`flex-1 max-w-[72px] mx-1.5 sm:mx-3 pt-3 text-center ${calendarCode && calendarCode !== r.code ? 'opacity-50' : ''}`}>
                  <p className={`text-[12px] sm:text-[13px] font-medium leading-tight whitespace-nowrap ${calendarCode === r.code ? 'text-pine' : 'text-ink'}`}>{r.code}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-ink-faint">
                    {r.attended}/{r.conducted}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detail rows */}
        <ul className="border-t border-rule divide-y divide-rule">
          {rows.map((r) => (
            <li key={r.code} className="px-6 py-3 flex items-center gap-4 text-[13px]">
              <span className={`w-1.5 h-6 shrink-0 ${r.conducted ? STATUS_STYLE[r.status].bar : 'bg-rule'}`} aria-hidden="true" />
              <span className="w-[86px] shrink-0 font-medium text-ink">{r.code}</span>
              <span className="flex-1 min-w-0 truncate text-ink-muted">{r.name}</span>
              <span className="font-mono text-[12px] text-ink-faint hidden sm:inline">
                {r.conducted ? `${r.attended} of ${r.conducted}` : 'No sessions yet'}
              </span>
              <span className={`w-12 text-right font-mono text-[13px] font-medium ${r.conducted ? STATUS_STYLE[r.status].text : 'text-ink-faint'}`}>
                {r.conducted ? formatPct(r.percent) : '—'}
              </span>
              {calendarEnabled && (
              <button
                type="button"
                onClick={() => openCalendar(r.code)}
                aria-pressed={calendarCode === r.code}
                className={`shrink-0 h-7 px-2.5 border font-mono text-[10.5px] uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                  calendarCode === r.code ? 'border-pine text-pine bg-pine-tint' : 'border-rule text-ink-muted hover:text-ink hover:bg-well'
                }`}
              >
                Days
              </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      {calendarSubject && calendarMonth && (
        <AttendanceCalendar
          key={calendarSubject.code}
          subject={calendarSubject}
          month={calendarMonth}
          months={months}
          onMonthChange={(m) => selectMonth(m.id)}
          onClose={() => setCalendarCode(null)}
        />
      )}
    </div>
  )
}
