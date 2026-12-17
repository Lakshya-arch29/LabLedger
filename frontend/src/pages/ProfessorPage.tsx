import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import SessionsExperimentsTab from '../components/workbench/SessionsExperimentsTab'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import { StatusBanner } from '../components/workbench/ui'
import { api, type LabSessionItem } from '../lib/api'

type SectionId = 'profile' | 'sessions' | 'experiments' | 'attendance' | 'marks'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'profile', index: '01', label: 'Profile', title: 'Your profile', lede: 'Your faculty profile and password settings.' },
  { id: 'sessions', index: '02', label: 'Assigned sessions', title: 'Assigned lab sessions', lede: 'Practical sessions assigned to you.' },
  { id: 'experiments', index: '03', label: 'Experiments', title: 'Experiments by subject', lede: 'Add or edit experiments before marks are entered.' },
  { id: 'attendance', index: '04', label: 'Attendance', title: 'Session & batch attendance', lede: 'Inspect attendance for your sessions and batch summaries.' },
  { id: 'marks', index: '05', label: 'Marks & audit', title: 'Experiment marks & audit', lede: 'Inspect batch marks and view marks audit history.' },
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
                <th className="px-5 py-2.5 font-normal">Subject</th>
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
                  <td className="px-5 py-3">{s.subjectCode}</td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-ink-muted">
                    No sessions assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
