import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import HodRegistryTab from '../components/workbench/HodRegistryTab'
import SessionsExperimentsTab from '../components/workbench/SessionsExperimentsTab'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import { StatusBanner } from '../components/workbench/ui'
import { api } from '../lib/api'

type SectionId = 'profile' | 'overview' | 'registry' | 'sessions' | 'records'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'profile', index: '01', label: 'Profile', title: 'Your profile', lede: 'Your account details and password settings.' },
  { id: 'overview', index: '02', label: 'Overview', title: 'Department overview', lede: 'Live counts across batches, students, labs, sessions and users.' },
  { id: 'registry', index: '03', label: 'Registry', title: 'Accounts, labs & profiles', lede: 'Create user accounts, student/faculty/assistant profiles, and manage lab assignments.' },
  { id: 'sessions', index: '04', label: 'Sessions', title: 'Sessions & experiments', lede: 'Schedule lab sessions and manage subject experiments.' },
  { id: 'records', index: '05', label: 'Attendance & audit', title: 'Attendance & marks audit', lede: 'Inspect batch attendance summaries and marks audit history.' },
]

interface HodPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function HodPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: HodPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [counts, setCounts] = useState({
    batches: 0,
    students: 0,
    subjects: 0,
    professors: 0,
    assistants: 0,
    labs: 0,
    sessions: 0,
    users: 0,
  })

  useEffect(() => {
    if (active !== 'overview') return
    Promise.allSettled([
      api.getBatches(),
      api.getStudents(),
      api.getSubjects(),
      api.getProfessors(),
      api.getLabAssistants(),
      api.getLabs(),
      api.getSessions(),
      api.getUsers(),
    ]).then((res) => {
      setCounts({
        batches: res[0].status === 'fulfilled' ? res[0].value.length : 0,
        students: res[1].status === 'fulfilled' ? res[1].value.length : 0,
        subjects: res[2].status === 'fulfilled' ? res[2].value.length : 0,
        professors: res[3].status === 'fulfilled' ? res[3].value.length : 0,
        assistants: res[4].status === 'fulfilled' ? res[4].value.length : 0,
        labs: res[5].status === 'fulfilled' ? res[5].value.length : 0,
        sessions: res[6].status === 'fulfilled' ? res[6].value.length : 0,
        users: res[7].status === 'fulfilled' ? res[7].value.length : 0,
      })
    })
  }, [active])

  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const handleError = (err: unknown) => {
    setSuccess(null)
    setError(err instanceof Error ? err.message : String(err))
  }
  const handleSuccess = (msg: string) => {
    setError(null)
    setSuccess(msg)
  }

  const cards = [
    { label: 'Batches', value: String(counts.batches) },
    { label: 'Students', value: String(counts.students) },
    { label: 'Subjects', value: String(counts.subjects) },
    { label: 'Professors', value: String(counts.professors) },
    { label: 'Lab assistants', value: String(counts.assistants) },
    { label: 'Labs', value: String(counts.labs) },
    { label: 'Sessions', value: String(counts.sessions) },
    { label: 'Active users', value: String(counts.users) },
  ]

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: 'Head of Department' }}
      greetingName={displayName}
      navLabel="HOD sections"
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
            idLine={session.user?.username || session.identifier}
            tag="HOD"
            badge="Verified admin"
            fields={[
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              { label: 'Date of birth', value: session.user?.dob || '—', mono: true },
              { label: 'Role', value: session.user?.role || 'HOD', mono: true },
              { label: 'Status', value: session.user?.active === false ? 'Inactive' : 'Active' },
              { label: 'Verified at', value: session.verifiedAt, mono: true },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'overview' && (
        <dl className="grid grid-cols-2 md:grid-cols-4 border border-rule bg-paper divide-x divide-y divide-rule [&>div]:-ml-px [&>div]:-mt-px">
          {cards.map((c) => (
            <div key={c.label} className="px-5 py-5">
              <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{c.label}</dt>
              <dd className="mt-1.5 font-serif text-[34px] leading-none text-ink">{c.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {active === 'registry' && <HodRegistryTab onSuccess={handleSuccess} onError={handleError} />}
      {active === 'sessions' && (
        <SessionsExperimentsTab session={session} onSuccess={handleSuccess} onError={handleError} />
      )}
      {active === 'records' && (
        <div className="space-y-8">
          <AttendanceTab session={session} onSuccess={handleSuccess} onError={handleError} />
          <MarksAuditTab session={session} onSuccess={handleSuccess} onError={handleError} />
        </div>
      )}
    </DashboardShell>
  )
}
