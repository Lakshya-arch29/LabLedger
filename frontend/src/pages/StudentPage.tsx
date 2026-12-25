import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import ScheduleSquares from '../components/ScheduleSquares'
import SubjectTiles from '../components/SubjectTiles'
import {
  api,
  type AttendanceCalendarDay,
  type LabSessionItem,
  type StudentAttendanceResponse,
  type StudentExperimentMarkOverview,
} from '../lib/api'
import { formatShortIso, localTodayIso, withViewTransition } from '../lib/viewTransition'

type SectionId = 'about' | 'schedule' | 'attendance' | 'marks'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'about', label: 'About', title: 'About' },
  { id: 'schedule', label: 'Schedule', title: 'Schedule' },
  { id: 'attendance', label: 'Attendance', title: 'Attendance' },
  { id: 'marks', label: 'Marks', title: 'Marks' },
]

interface StudentPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function StudentPage({
  session,
  theme,
  onToggleTheme,
  onOpenWorkbench,
  onSignOut,
}: StudentPageProps) {
  const [active, setActive] = useState<SectionId>('about')
  const [attendance, setAttendance] = useState<StudentAttendanceResponse | null>(null)
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [error, setError] = useState<string | null>(null)

  // Separate Attendance Bar Graph -> Month Calendar state
  const [selectedAttSubj, setSelectedAttSubj] = useState('')
  const [calYear, setCalYear] = useState(() => new Date().getFullYear())
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth()) // 0-indexed
  const [calDays, setCalDays] = useState<AttendanceCalendarDay[]>([])
  const [loadingCal, setLoadingCal] = useState(false)

  // Marks Subject Tiles -> Experiment overview w/ standing & scheduledDate
  const [selectedMarkSubj, setSelectedMarkSubj] = useState('')
  const [markOverview, setMarkOverview] = useState<StudentExperimentMarkOverview[]>([])
  const [loadingMarks, setLoadingMarks] = useState(false)

  const rollNo = session.user?.rollNo ?? ''
  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const batchName = session.user?.batchName || attendance?.batchName || '—'
  const todayIso = localTodayIso()

  useEffect(() => {
    if (!rollNo) return
    setError(null)
    Promise.all([api.getStudentAttendance(rollNo), api.getStudentSessions(rollNo)])
      .then(([att, sess]) => {
        setAttendance(att)
        setSessions(sess)
        if (!selectedAttSubj && att.subjects.length > 0) {
          setSelectedAttSubj(att.subjects[0].subjectCode)
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [rollNo])

  // Derive subjects scheduled for the student's batch
  const scheduledSubjects = Array.from(
    new Map(sessions.map((s) => [s.subjectCode, { code: s.subjectCode, name: s.subjectName }])).values(),
  )

  const monthParam = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`

  useEffect(() => {
    if (active !== 'attendance' || !rollNo || !selectedAttSubj) {
      setCalDays([])
      return
    }
    setLoadingCal(true)
    api
      .getStudentAttendanceCalendar(rollNo, selectedAttSubj, monthParam)
      .then(setCalDays)
      .catch(() => setCalDays([]))
      .finally(() => setLoadingCal(false))
  }, [active, rollNo, selectedAttSubj, monthParam])

  useEffect(() => {
    if (active !== 'marks' || !rollNo || !selectedMarkSubj) {
      setMarkOverview([])
      return
    }
    setLoadingMarks(true)
    setError(null)
    api
      .getStudentMarksOverview(rollNo, selectedMarkSubj)
      .then(setMarkOverview)
      .catch((err) => {
        setMarkOverview([])
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => setLoadingMarks(false))
  }, [active, rollNo, selectedMarkSubj])

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
  const firstWeekday = new Date(calYear, calMonth, 1).getDay()
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate()
  const calByDate = new Map<string, AttendanceCalendarDay>()
  calDays.forEach((d) => calByDate.set(d.date.slice(0, 10), d))

  const activeAttSummary = attendance?.subjects.find((s) => s.subjectCode === selectedAttSubj)

  function standingBadge(s: StudentExperimentMarkOverview['standing']) {
    if (s === 'AHEAD') return { label: 'Ahead', cls: 'bg-good/15 text-good' }
    if (s === 'ON_TRACK') return { label: 'On track', cls: 'bg-pine-tint text-pine' }
    if (s === 'BEHIND') return { label: 'Behind', cls: 'bg-bad/15 text-bad' }
    return null
  }

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Student · ${batchName}` }}
      navLabel="Student sections"
      sections={SECTIONS}
      active={active}
      onSelect={(id) => {
        setActive(id)
        setError(null)
      }}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      {error && (
        <div role="alert" className="mb-5 px-4 py-3 rounded-[12px] border border-bad/40 bg-bad/10 text-bad text-[13px]">
          {error}
        </div>
      )}

      {active === 'about' && (
        <div className="space-y-6">
          <ProfileCard
            name={displayName}
            initials={displayInitials}
            idLine={rollNo ? `Roll ${rollNo}` : session.identifier}
            tag={batchName}
            badge="Student"
            fields={[
              { label: 'Full name', value: displayName },
              { label: 'Roll number', value: rollNo || '—', mono: true },
              { label: 'Batch', value: batchName, mono: true },
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              {
                label: 'Overall attendance',
                value: attendance ? `${Math.round(attendance.overallPercentage)}%` : '—',
                mono: true,
              },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'schedule' && <ScheduleSquares session={session} sessions={sessions} />}

      {active === 'attendance' && (
        <div className="max-w-[920px] space-y-6">
          <section className="rounded-[18px] bg-paper border border-rule p-6 space-y-5">
            <div>
              <h2 className="text-[18px] font-bold text-ink">Attendance by subject</h2>
              <p className="mt-1 text-[13.5px] text-ink-muted">
                Click any bar to view the month calendar of present and absent days.
              </p>
            </div>

            {!attendance ? (
              <p className="text-[13.5px] text-ink-muted">Loading attendance…</p>
            ) : attendance.subjects.length === 0 ? (
              <p className="text-[13.5px] text-ink-muted">No attendance recorded yet.</p>
            ) : (
              <div className="flex items-stretch justify-around gap-3 pt-2 overflow-x-auto">
                {attendance.subjects.map((sub) => {
                  const isSel = sub.subjectCode === selectedAttSubj
                  const pct = Math.round(sub.percentage)
                  return (
                    <button
                      key={sub.subjectCode}
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => withViewTransition(() => setSelectedAttSubj(sub.subjectCode))}
                      className={`flex-1 min-w-[96px] flex flex-col items-center gap-2.5 px-3 py-3 rounded-[14px] cursor-pointer transition-colors ${
                        isSel ? 'bg-pine-tint' : 'hover:bg-well'
                      }`}
                    >
                      <span className={`text-[15px] font-bold font-mono ${isSel ? 'text-pine' : 'text-ink'}`}>
                        {pct}%
                      </span>
                      <div className="w-full max-w-[78px] h-[168px] rounded-[12px] bg-well border border-rule flex items-end p-1 overflow-hidden">
                        <div
                          className={`w-full rounded-[8px] transition-all duration-300 ${
                            isSel ? 'bg-pine' : 'bg-rule-strong'
                          }`}
                          style={{ height: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <div className="text-center">
                        <div className="text-[14px] font-bold text-ink">{sub.subjectCode}</div>
                        <div className="text-[12px] font-mono text-ink-muted">
                          {sub.presentCount}/{sub.totalSessions}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {selectedAttSubj && (
            <section className="reveal rounded-[18px] bg-paper border border-rule p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold text-ink">
                    {activeAttSummary?.subjectName || selectedAttSubj} ({selectedAttSubj})
                  </h2>
                  <p className="mt-1 text-[13px] font-mono text-ink-muted">
                    {loadingCal ? 'Loading month…' : (
                      <>
                        <span className="text-good font-semibold">
                          {calDays.filter((d) => d.status === 'PRESENT').length} Present
                        </span>
                        {' · '}
                        <span className="text-bad font-semibold">
                          {calDays.filter((d) => d.status === 'ABSENT').length} Absent
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalMonth(11)
                        setCalYear((y) => y - 1)
                      } else {
                        setCalMonth((m) => m - 1)
                      }
                    }}
                    className="h-9 w-9 rounded-[10px] border border-rule-strong bg-well text-ink cursor-pointer"
                  >
                    ‹
                  </button>
                  <span className="min-w-[138px] text-center text-[14px] font-semibold text-ink">{monthLabel}</span>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalMonth(0)
                        setCalYear((y) => y + 1)
                      } else {
                        setCalMonth((m) => m + 1)
                      }
                    }}
                    className="h-9 w-9 rounded-[10px] border border-rule-strong bg-well text-ink cursor-pointer"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] font-medium text-ink-muted">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <div key={`pad-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1
                  const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                  const entry = calByDate.get(iso)
                  const isT = iso === todayIso
                  return (
                    <div
                      key={iso}
                      title={`${iso}${entry ? ` · ${entry.status}` : ''}`}
                      className={`aspect-square rounded-[10px] border flex flex-col items-center justify-center gap-0.5 text-[13px] ${
                        entry?.status === 'PRESENT'
                          ? 'bg-good/15 border-good/45 text-good font-bold'
                          : entry?.status === 'ABSENT'
                          ? 'bg-bad/15 border-bad/45 text-bad font-bold'
                          : 'bg-canvas border-rule text-ink-muted'
                      } ${isT ? 'outline-2 outline-pine -outline-offset-2' : ''}`}
                    >
                      <span className="font-mono">{dayNum}</span>
                      {entry && (
                        <span className="text-[10px] leading-none">{entry.status === 'PRESENT' ? 'P' : 'A'}</span>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="pt-3 border-t border-rule flex flex-wrap gap-5 text-[12.5px] text-ink-muted">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-good/15 border border-good/45" /> Present (P)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-bad/15 border border-bad/45" /> Absent (A)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded border-2 border-pine" /> Today
                </span>
              </div>
            </section>
          )}
        </div>
      )}

      {active === 'marks' && (
        <div className="max-w-[900px] space-y-6">
          <div className="space-y-3">
            <p className="text-[14px] text-ink-muted">Select a subject to inspect your marks and batch standing</p>
            <SubjectTiles
              subjects={scheduledSubjects}
              selectedCode={selectedMarkSubj}
              onSelect={(code) => withViewTransition(() => setSelectedMarkSubj(code))}
              emptyMessage="No subjects have scheduled lab sessions for your batch yet."
            />
          </div>

          {selectedMarkSubj && (
            <div className="reveal rounded-[16px] bg-paper border border-rule overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-rule text-[13px] font-medium text-ink-muted">
                    <th className="px-5 py-3.5">Experiment</th>
                    <th className="px-4 py-3.5">Your marks</th>
                    <th className="px-4 py-3.5">Info</th>
                    <th className="px-5 py-3.5 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule text-[14.5px]">
                  {loadingMarks && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-ink-muted">
                        Loading marks…
                      </td>
                    </tr>
                  )}
                  {!loadingMarks &&
                    markOverview.map((row) => {
                      const badge = standingBadge(row.standing)
                      let info = ''
                      if (row.marksObtained != null && row.batchAverage != null) {
                        info = `Batch avg: ${row.batchAverage}/${row.maxMarks}`
                      } else if (row.marksObtained == null && row.scheduledDate) {
                        info = `Scheduled: ${formatShortIso(row.scheduledDate).date}`
                      }
                      return (
                        <tr key={row.experimentId}>
                          <td className="px-5 py-4 font-medium text-ink">
                            Exp {row.expNo}: {row.title}
                          </td>
                          <td className="px-4 py-4 font-mono font-bold text-ink">
                            {row.marksObtained != null ? `${row.marksObtained} / ${row.maxMarks}` : ''}
                          </td>
                          <td className="px-4 py-4 text-[13px] font-mono text-ink-muted">{info}</td>
                          <td className="px-5 py-4 text-right">
                            {badge && (
                              <span className={`inline-block text-[12.5px] font-bold px-3 py-1 rounded-full ${badge.cls}`}>
                                {badge.label}
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  {!loadingMarks && markOverview.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-ink-muted">
                        No experiments found for {selectedMarkSubj}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  )
}
