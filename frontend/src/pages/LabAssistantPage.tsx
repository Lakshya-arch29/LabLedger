import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ScheduleSection from '../components/professor/ScheduleSection'
import EntrySection from '../components/assistant/EntrySection'
import ReportsSection from '../components/assistant/ReportsSection'
import { ASSISTANT_BATCHES, ASSISTANT_PROFESSOR, LAB_ASSISTANT, ensureSeedReports } from '../data/labAssistant'
import { getAttendance, getReports, useLedgerVersion } from '../data/ledgerStore'
import { sessionsForBatch } from '../data/professor'
import { TODAY } from '../lib/dates'

type SectionId = 'profile' | 'schedule' | 'entry' | 'reports'

const SECTIONS: ShellSection<SectionId>[] = [
  {
    id: 'profile',
    index: '01',
    label: 'Profile',
    title: 'Your profile',
    lede: 'Your details as recorded by the department. Contact the office to correct anything.',
  },
  {
    id: 'schedule',
    index: '02',
    label: 'Weekly schedule',
    title: 'Weekly schedule',
    lede: 'Practical sessions you run this week. Select a session to see which experiments are done and which remain.',
  },
  {
    id: 'entry',
    index: '03',
    label: 'Enter marks',
    title: 'Attendance & marks',
    lede: 'Choose a session, then take attendance or enter marks for every student. Export the sheets to Excel.',
  },
  {
    id: 'reports',
    index: '04',
    label: 'Reports',
    title: 'Mismatch reports',
    lede: 'Students who think their marks are wrong report them here. Verify against the certified journal and correct or keep the entry.',
  },
]

interface LabAssistantPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function LabAssistantPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: LabAssistantPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const [entrySessionId, setEntrySessionId] = useState<string | null>(null)
  const displayName = session.user?.name || session.user?.username || LAB_ASSISTANT.fullName
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const displayStaffId = session.user?.staffId || LAB_ASSISTANT.staffId
  useLedgerVersion()

  useEffect(() => {
    ensureSeedReports()
  }, [])

  const batchIds = new Set(ASSISTANT_BATCHES.map((b) => b.id))
  const openReports = getReports().filter((r) => r.status === 'open' && batchIds.has(r.batchId)).length
  const todaysPending = ASSISTANT_BATCHES.flatMap(sessionsForBatch).filter(
    (s) => s.date.toDateString() === TODAY.toDateString() && !getAttendance(s.id),
  ).length

  const badges: Partial<Record<SectionId, ShellSection<SectionId>['badge']>> = {
    entry: todaysPending ? { count: todaysPending, tone: 'bg-warn/15 text-warn', label: 'sessions today without attendance' } : undefined,
    reports: openReports ? { count: openReports, tone: 'bg-bad/15 text-bad', label: 'reports to review' } : undefined,
  }

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Lab Assistant · ${displayStaffId}` }}
      greetingName={displayName.split(' ')[0]}
      navLabel="Lab assistant sections"
      sections={SECTIONS.map((s) => ({ ...s, badge: badges[s.id] }))}
      active={active}
      onSelect={(id) => {
        setActive(id)
        if (id !== 'entry') setEntrySessionId(null)
      }}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      {active === 'profile' && (
        <ProfileCard
          name={displayName}
          initials={displayInitials}
          idLine={displayStaffId}
          tag="Lab staff"
          badge="Verified lab staff"
          fields={[
            { label: 'Full name', value: displayName },
            { label: 'Staff ID', value: displayStaffId, mono: true },
            { label: 'Designation', value: LAB_ASSISTANT.designation },
            { label: 'Department', value: LAB_ASSISTANT.department },
            { label: 'Labs assigned', value: LAB_ASSISTANT.labs.join(', ') },
            {
              label: 'Batches assigned',
              value: ASSISTANT_BATCHES.map((b) => b.id).join(', '),
              note: `${ASSISTANT_PROFESSOR.subjectCode} practicals with ${ASSISTANT_PROFESSOR.shortName}`,
            },
            { label: 'Shift', value: LAB_ASSISTANT.shift },
            { label: 'Phone', value: LAB_ASSISTANT.phone, mono: true },
            { label: 'Email', value: LAB_ASSISTANT.email },
            { label: 'Login ID', value: session.identifier, mono: true, note: 'Used for verification' },
          ]}
        />
      )}
      {active === 'schedule' && (
        <ScheduleSection
          batches={ASSISTANT_BATCHES}
          viewer="assistant"
          onOpenSession={(s) => {
            setEntrySessionId(s.id)
            setActive('entry')
          }}
        />
      )}
      {active === 'entry' && <EntrySection initialSessionId={entrySessionId} />}
      {active === 'reports' && <ReportsSection />}
    </DashboardShell>
  )
}
