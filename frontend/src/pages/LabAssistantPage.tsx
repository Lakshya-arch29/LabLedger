import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import ScheduleSquares from '../components/ScheduleSquares'
import { api, type LabItem, type LabSessionItem } from '../lib/api'
import { localTodayIso } from '../lib/viewTransition'

type SectionId = 'about' | 'schedule'

// Lab Assistant only needs About and Schedule (no subject/experiments section)
const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'about', label: 'About', title: 'About' },
  { id: 'schedule', label: 'Schedule', title: 'Schedule' },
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
  const [active, setActive] = useState<SectionId>('about')
  const [labs, setLabs] = useState<LabItem[]>([])
  const [sessions, setSessions] = useState<LabSessionItem[]>([])

  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const staffId = session.user?.staffId || session.identifier
  const todayIso = localTodayIso()

  const refresh = () => {
    Promise.allSettled([api.getLabs(), api.getSessions()]).then((res) => {
      if (res[0].status === 'fulfilled') setLabs(res[0].value)
      if (res[1].status === 'fulfilled') setSessions(res[1].value)
    })
  }

  useEffect(() => {
    refresh()
  }, [])

  const todayCount = sessions.filter((s) => s.sessionDate.slice(0, 10) === todayIso).length

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Lab Assistant · ${staffId}` }}
      navLabel="Lab assistant sections"
      sections={SECTIONS}
      active={active}
      onSelect={setActive}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      {active === 'about' && (
        <div className="space-y-6">
          <ProfileCard
            name={displayName}
            initials={displayInitials}
            idLine={staffId}
            tag="Lab staff"
            badge="Lab Assistant"
            fields={[
              { label: 'Full name', value: displayName },
              { label: 'Staff ID', value: staffId, mono: true },
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              { label: 'Assigned labs', value: labs.length ? labs.map((l) => l.name).join(', ') : 'None assigned yet' },
              { label: "Today's sessions", value: `${todayCount} scheduled (${todayIso})`, mono: true },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'schedule' && (
        <ScheduleSquares session={session} sessions={sessions} onRefresh={refresh} />
      )}
    </DashboardShell>
  )
}
