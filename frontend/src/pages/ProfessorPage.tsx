import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import SessionsExperimentsTab from '../components/workbench/SessionsExperimentsTab'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import { StatusBanner, Panel } from '../components/workbench/ui'
import {
  api,
  type LabSessionItem,
  type ProfessorExperimentStatusItem,
  type ProfessorSubjectItem,
} from '../lib/api'

type SectionId = 'profile' | 'sessions' | 'subjects' | 'experiments' | 'attendance' | 'marks'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'profile', index: '01', label: 'Profile', title: 'Your profile', lede: 'Your faculty profile and password settings.' },
  { id: 'sessions', index: '02', label: 'Assigned sessions', title: 'Assigned lab sessions', lede: 'Practical sessions assigned to you.' },
  { id: 'subjects', index: '03', label: 'My subjects', title: 'Assigned subjects & status', lede: 'Select a subject to see only the experiments taught in your sessions and their status.' },
  { id: 'experiments', index: '04', label: 'Experiments', title: 'Experiments by subject', lede: 'Add or edit experiments before marks are entered.' },
  { id: 'attendance', index: '05', label: 'Attendance', title: 'Session & batch attendance', lede: 'Inspect attendance for your sessions and batch summaries.' },
  { id: 'marks', index: '06', label: 'Marks & audit', title: 'Experiment marks & audit', lede: 'Inspect batch marks and view marks audit history.' },
]

interface ProfessorPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function ProfessorPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: ProfessorPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [mySubjects, setMySubjects] = useState<ProfessorSubjectItem[]>([])
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null)
  const [expStatuses, setExpStatuses] = useState<ProfessorExperimentStatusItem[]>([])
  const [loadingStatus, setLoadingStatus] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.replace('Prof. ', '').slice(0, 2).toUpperCase()
  const facultyId = session.user?.facultyId || session.identifier

  useEffect(() => {
    if (active !== 'sessions') return
    api
      .getSessions()
      .then(setSessions)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [active])

  useEffect(() => {
    if (active !== 'subjects') return
    api
      .getMyProfessorSubjects()
      .then((list) => {
        setMySubjects(list)
        if (list.length > 0 && !list.some((s) => s.subjectCode === selectedSubject)) {
          setSelectedSubject(list[0].subjectCode)
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [active])

  useEffect(() => {
    if (active !== 'subjects' || !selectedSubject) {
      setExpStatuses([])
      return
    }
    setLoadingStatus(true)
    api
      .getMyProfessorExperimentStatus(selectedSubject)
      .then(setExpStatuses)
      .catch((err) => {
        setExpStatuses([])
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => setLoadingStatus(false))
  }, [active, selectedSubject])

  const handleError = (err: unknown) => {
    setSuccess(null)
    setError(err instanceof Error ? err.message : String(err))
  }
  const handleSuccess = (msg: string) => {
    setError(null)
    setSuccess(msg)
  }

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Professor · ${facultyId}` }}
      greetingName={displayName.replace('Prof. ', '').split(' ')[0]}
      navLabel="Professor sections"
      sections={SECTIONS}
      active={active}
      onSelect={(id) => {
        setActive(id)
        setError(null)
        setSuccess(null)
      }}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />

      {active === 'profile' && (
        <div className="space-y-6">
          <ProfileCard
            name={displayName}
            initials={displayInitials}
            idLine={facultyId}
            tag="Faculty"
            badge="Verified faculty"
            fields={[
              { label: 'Full name', value: displayName },
              { label: 'Faculty ID', value: facultyId, mono: true },
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              { label: 'Date of birth', value: session.user?.dob || '—', mono: true },
              { label: 'Role', value: session.user?.role || 'PROFESSOR', mono: true },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'sessions' && (
        <div className="bg-paper border border-rule overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-rule font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
              <tr>
                <th className="px-5 py-2.5 font-normal">ID</th>
                <th className="px-3 py-2.5 font-normal">Date</th>
                <th className="px-3 py-2.5 font-normal">Time</th>
                <th className="px-3 py-2.5 font-normal">Lab</th>
                <th className="px-3 py-2.5 font-normal">Batch</th>
                <th className="px-3 py-2.5 font-normal">Subject</th>
                <th className="px-5 py-2.5 font-normal">Experiment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-mono text-[12px]">#{s.id}</td>
                  <td className="px-3 py-3 font-mono text-[12px]">{s.sessionDate}</td>
                  <td className="px-3 py-3 font-mono text-[12px]">
                    {s.startTime}–{s.endTime}
                  </td>
                  <td className="px-3 py-3">{s.labName}</td>
                  <td className="px-3 py-3 font-mono text-[12px]">{s.batchName}</td>
                  <td className="px-3 py-3">{s.subjectCode}</td>
                  <td className="px-5 py-3 text-[12px] text-ink-muted">
                    {s.experimentNo != null ? `Exp ${s.experimentNo}: ${s.experimentTitle || ''}` : '—'}
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-ink-muted">
                    No sessions assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {active === 'subjects' && (
        <div className="space-y-6">
          <Panel
            title="Your assigned subjects"
            subtitle="GET /api/professor/me/subjects — Click a subject to view experiment progress for your sessions."
          >
            {mySubjects.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {mySubjects.map((s) => {
                  const isSelected = selectedSubject === s.subjectCode
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSubject(s.subjectCode)}
                      className={`px-4 py-2 text-[13px] border cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-pine text-paper border-pine'
                          : 'bg-paper text-ink border-rule hover:border-pine'
                      }`}
                    >
                      <span className="font-mono text-[11px] mr-2 opacity-80">{s.subjectCode}</span>
                      <span>{s.subjectName}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="text-[13px] text-ink-muted">No subjects are assigned to you yet.</p>
            )}
          </Panel>

          {selectedSubject && (
            <Panel
              title={`Experiment status · ${selectedSubject}`}
              subtitle="GET /api/professor/me/subjects/{subject}/experiments/status — Only experiments taught in your sessions."
            >
              <div className="border border-rule overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                    <tr>
                      <th className="px-4 py-2.5 font-normal">Exp No</th>
                      <th className="px-3 py-2.5 font-normal">Title</th>
                      <th className="px-3 py-2.5 font-normal">Max Marks</th>
                      <th className="px-3 py-2.5 font-normal">Marks Entered</th>
                      <th className="px-4 py-2.5 font-normal text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {!loadingStatus &&
                      expStatuses.map((exp) => (
                        <tr key={exp.id}>
                          <td className="px-4 py-3 font-mono text-[12px]">Exp {exp.expNo}</td>
                          <td className="px-3 py-3">{exp.title}</td>
                          <td className="px-3 py-3 font-mono text-[12px]">{exp.maxMarks}</td>
                          <td className="px-3 py-3 font-mono text-[12px]">{exp.gradedCount}</td>
                          <td className="px-4 py-3 text-right font-mono text-[11px] tracking-[0.08em]">
                            <span
                              className={`inline-block px-2 py-0.5 border ${
                                exp.status === 'DONE'
                                  ? 'border-ok text-ok'
                                  : 'border-rule text-ink-muted'
                              }`}
                            >
                              {exp.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    {loadingStatus && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-ink-muted">
                          Loading experiments…
                        </td>
                      </tr>
                    )}
                    {!loadingStatus && expStatuses.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-ink-muted">
                          No experiments are linked to your sessions for {selectedSubject} yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </div>
      )}

      {active === 'experiments' && (
        <SessionsExperimentsTab session={session} onSuccess={handleSuccess} onError={handleError} />
      )}
      {active === 'attendance' && (
        <AttendanceTab session={session} onSuccess={handleSuccess} onError={handleError} />
      )}
      {active === 'marks' && (
        <MarksAuditTab session={session} onSuccess={handleSuccess} onError={handleError} />
      )}
    </DashboardShell>
  )
}
