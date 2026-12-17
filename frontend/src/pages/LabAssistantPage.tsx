import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import { StatusBanner } from '../components/workbench/ui'
import { api, type LabItem, type LabSessionItem } from '../lib/api'

type SectionId = 'profile' | 'sessions' | 'attendance' | 'marks'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'profile', index: '01', label: 'Profile', title: 'Your profile', lede: 'Your staff details and assigned labs.' },
  { id: 'sessions', index: '02', label: 'Assigned sessions', title: 'Assigned lab sessions', lede: 'Sessions scheduled in labs assigned to you.' },
  { id: 'attendance', index: '03', label: 'Attendance', title: 'Take / update attendance', lede: 'Select an assigned session and submit or update attendance.' },
  { id: 'marks', index: '04', label: 'Marks', title: 'Enter / update marks', lede: 'Enter single or bulk marks for experiments.' },
]

interface LabAssistantPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function LabAssistantPage({
  session,
  theme,
  onToggleTheme,
  onOpenWorkbench,
  onSignOut,
}: LabAssistantPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const [labs, setLabs] = useState<LabItem[]>([])
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const staffId = session.user?.staffId || session.identifier

  useEffect(() => {
    Promise.allSettled([api.getLabs(), api.getSessions()]).then((res) => {
      if (res[0].status === 'fulfilled') setLabs(res[0].value)
      if (res[1].status === 'fulfilled') setSessions(res[1].value)
    })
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
      user={{ name: displayName, initials: displayInitials, caption: `Lab Assistant · ${staffId}` }}
      greetingName={displayName.split(' ')[0]}
      navLabel="Lab assistant sections"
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
            idLine={staffId}
            tag="Lab staff"
            badge="Verified lab staff"
            fields={[
              { label: 'Full name', value: displayName },
              { label: 'Staff ID', value: staffId, mono: true },
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              { label: 'Date of birth', value: session.user?.dob || '—', mono: true },
              { label: 'Assigned labs', value: labs.length ? labs.map((l) => l.name).join(', ') : 'None assigned yet' },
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
                <th className="px-5 py-2.5 font-normal">Professor</th>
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
                  <td className="px-5 py-3">{s.professorName}</td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-ink-muted">
                    No sessions scheduled in your assigned lab yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
