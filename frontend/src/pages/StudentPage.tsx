import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import {
  api,
  type ExperimentItem,
  type LabSessionItem,
  type MarkItem,
  type StudentAttendanceResponse,
} from '../lib/api'

type SectionId = 'profile' | 'attendance' | 'marks' | 'sessions'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'profile', index: '01', label: 'Profile', title: 'Your profile', lede: 'Your details as recorded by the department.' },
  { id: 'attendance', index: '02', label: 'Attendance', title: 'Attendance', lede: 'Live attendance summary across your subjects.' },
  { id: 'marks', index: '03', label: 'Marks', title: 'Experiment marks', lede: 'Marks entered by lab assistants and remaining experiments.' },
  { id: 'sessions', index: '04', label: 'Sessions', title: 'Lab sessions', lede: 'Practical sessions scheduled for your batch.' },
]

function attendanceTone(pct: number) {
  if (pct >= 75) return { text: 'text-good', bar: 'bg-good' }
  if (pct >= 60) return { text: 'text-warn', bar: 'bg-warn' }
  return { text: 'text-bad', bar: 'bg-bad' }
}

interface StudentPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function StudentPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: StudentPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const [attendance, setAttendance] = useState<StudentAttendanceResponse | null>(null)
  const [marks, setMarks] = useState<MarkItem[]>([])
  const [remaining, setRemaining] = useState<ExperimentItem[]>([])
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [error, setError] = useState<string | null>(null)

  const rollNo = session.user?.rollNo ?? ''
  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const batchName = session.user?.batchName || attendance?.batchName || '—'
  const firstName = displayName.split(' ')[0]

  useEffect(() => {
    if (!rollNo) return
    setError(null)
    Promise.all([
      api.getStudentAttendance(rollNo),
      api.getStudentMarks(rollNo),
      api.getRemainingExperiments(rollNo),
      api.getStudentSessions(rollNo),
    ])
      .then(([att, m, rem, sess]) => {
        setAttendance(att)
        setMarks(m)
        setRemaining(rem)
        setSessions(sess)
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [rollNo])

  const badges: Partial<Record<SectionId, ShellSection<SectionId>['badge']>> = {
    marks: remaining.length ? { count: remaining.length, tone: 'bg-warn/15 text-warn', label: 'experiments remaining' } : undefined,
  }

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Student · ${batchName}` }}
      greetingName={firstName}
      navLabel="Student sections"
      sections={SECTIONS.map((s) => ({ ...s, badge: badges[s.id] }))}
      active={active}
      onSelect={setActive}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      {error && (
        <div role="alert" className="mb-6 px-4 py-3 border border-oxide/35 bg-oxide-tint text-oxide text-[13px]">
          {error}
        </div>
      )}

      {active === 'profile' && (
        <div className="space-y-6">
          <ProfileCard
            name={displayName}
            initials={displayInitials}
            idLine={rollNo ? `Roll ${rollNo}` : session.identifier}
            tag={batchName}
            badge="Enrolled student"
            fields={[
              { label: 'Full name', value: displayName },
              { label: 'Roll number', value: rollNo || '—', mono: true },
              { label: 'Batch', value: batchName, mono: true },
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              { label: 'Date of birth', value: session.user?.dob || '—', mono: true },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'attendance' && (
        <div className="space-y-6">
          {!attendance ? (
            <div className="bg-paper border border-rule p-6 text-[13px] text-ink-muted">Loading attendance…</div>
          ) : (
            <>
              <dl className="grid grid-cols-2 md:grid-cols-4 border border-rule bg-paper divide-x divide-y divide-rule [&>div]:-ml-px [&>div]:-mt-px">
                <div className="px-5 py-5">
                  <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Overall</dt>
                  <dd className={`mt-1.5 font-serif text-[34px] leading-none ${attendanceTone(attendance.overallPercentage).text}`}>
                    {Math.round(attendance.overallPercentage)}%
                  </dd>
                </div>
                <div className="px-5 py-5">
                  <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Present</dt>
                  <dd className="mt-1.5 font-serif text-[34px] leading-none text-ink">{attendance.presentCount}</dd>
                </div>
                <div className="px-5 py-5">
                  <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Absent</dt>
                  <dd className="mt-1.5 font-serif text-[34px] leading-none text-ink">{attendance.absentCount}</dd>
                </div>
                <div className="px-5 py-5">
                  <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Total sessions</dt>
                  <dd className="mt-1.5 font-serif text-[34px] leading-none text-ink">{attendance.totalSessions}</dd>
                </div>
              </dl>

              <div className="bg-paper border border-rule divide-y divide-rule">
                {attendance.subjects.length === 0 ? (
                  <p className="px-5 py-6 text-[13px] text-ink-muted">No attendance recorded yet.</p>
                ) : (
                  attendance.subjects.map((sub) => {
                    const tone = attendanceTone(sub.percentage)
                    return (
                      <div key={sub.subjectCode} className="px-5 py-4 space-y-2">
                        <div className="flex items-baseline justify-between gap-4">
                          <div>
                            <span className="text-[14px] font-medium text-ink">{sub.subjectName}</span>
                            <span className="ml-2 font-mono text-[11px] text-ink-faint">{sub.subjectCode}</span>
                          </div>
                          <div className="font-mono text-[12.5px]">
                            <span className={tone.text}>{Math.round(sub.percentage)}%</span>
                            <span className="ml-2 text-ink-muted">
                              ({sub.presentCount}/{sub.totalSessions})
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 bg-well">
                          <div className={`h-full ${tone.bar}`} style={{ width: `${Math.min(100, sub.percentage)}%` }} />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </>
          )}
        </div>
      )}

      {active === 'marks' && (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">
              Recorded marks ({marks.length})
            </h2>
            <div className="bg-paper border border-rule overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
                  <tr>
                    <th className="px-5 py-2.5 font-normal">Subject</th>
                    <th className="px-3 py-2.5 font-normal">Experiment</th>
                    <th className="px-3 py-2.5 font-normal">Marks</th>
                    <th className="px-5 py-2.5 font-normal">Entered by</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {marks.map((m) => (
                    <tr key={`${m.experimentId}-${m.rollNo}`}>
                      <td className="px-5 py-3 font-mono text-[12px]">{m.subjectCode}</td>
                      <td className="px-3 py-3">
                        Exp {m.expNo} · {m.experimentTitle}
                      </td>
                      <td className="px-3 py-3 font-mono text-[13px] text-good">
                        {m.marksObtained} / {m.maxMarks}
                      </td>
                      <td className="px-5 py-3 font-mono text-[12px] text-ink-muted">{m.enteredByStaffId ?? '—'}</td>
                    </tr>
                  ))}
                  {marks.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-6 text-center text-ink-muted">
                        No marks recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">
              Remaining experiments ({remaining.length})
            </h2>
            <div className="bg-paper border border-rule divide-y divide-rule">
              {remaining.map((exp) => (
                <div key={exp.id} className="px-5 py-3 flex items-center justify-between gap-4 text-[13px]">
                  <div>
                    <span className="font-mono text-[12px] text-ink-muted mr-2">{exp.subjectCode}</span>
                    <span className="text-ink">
                      Exp {exp.expNo} · {exp.title}
                    </span>
                  </div>
                  <span className="font-mono text-[12px] text-warn">Max {exp.maxMarks}</span>
                </div>
              ))}
              {remaining.length === 0 && (
                <p className="px-5 py-6 text-center text-[13px] text-ink-muted">No pending experiments.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {active === 'sessions' && (
        <div className="bg-paper border border-rule overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
              <tr>
                <th className="px-5 py-2.5 font-normal">Date</th>
                <th className="px-3 py-2.5 font-normal">Time</th>
                <th className="px-3 py-2.5 font-normal">Subject</th>
                <th className="px-3 py-2.5 font-normal">Lab</th>
                <th className="px-5 py-2.5 font-normal">Professor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-mono text-[12px]">{s.sessionDate}</td>
                  <td className="px-3 py-3 font-mono text-[12px]">
                    {s.startTime}–{s.endTime}
                  </td>
                  <td className="px-3 py-3">{s.subjectCode}</td>
                  <td className="px-3 py-3">{s.labName}</td>
                  <td className="px-5 py-3">{s.professorName}</td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-ink-muted">
                    No sessions scheduled for your batch yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  )
}
