import { useMemo, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import { STUDENT_PROFILE } from '../data/student'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import type { ThemeMode } from '../components/ThemeToggle'
import ProfileSection from '../components/student/ProfileSection'
import AttendanceSection from '../components/student/AttendanceSection'
import MarksSection from '../components/student/MarksSection'
import NoticesSection from '../components/student/NoticesSection'
import { NOTICES } from '../data/notices'
import { SUBJECT_PLANS, experimentsFor } from '../data/experiments'

type SectionId = 'profile' | 'attendance' | 'marks' | 'notices'

const SECTIONS: ShellSection<SectionId>[] = [
  {
    id: 'profile',
    index: '01',
    label: 'Profile',
    title: 'Your profile',
    lede: 'Your details as recorded by the department. Contact the office to correct anything.',
  },
  {
    id: 'attendance',
    index: '02',
    label: 'Attendance',
    title: 'Attendance',
    lede: 'Semester III attendance from July to date. Keep every subject at 75% or above.',
  },
  {
    id: 'marks',
    index: '03',
    label: 'Marks',
    title: 'Experiment marks',
    lede: 'Marks entered by the lab assistant for each experiment. Report a mismatch if anything looks wrong.',
  },
  {
    id: 'notices',
    index: '04',
    label: 'Notices',
    title: 'Notices',
    lede: 'Messages, polls and files from your professors, lab assistants and the HOD for your batch.',
  },
]

interface StudentPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function StudentPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: StudentPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const profile = STUDENT_PROFILE
  const displayName = session.user?.name || session.user?.username || profile.fullName
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const displayBatch = session.user?.batchName || profile.batch
  const firstName = displayName.split(' ')[0]

  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(NOTICES.filter((n) => n.initiallyRead).map((n) => n.id)))
  const [votes, setVotes] = useState<Record<string, string>>({})
  const unreadCount = NOTICES.filter((n) => !readIds.has(n.id)).length
  const pendingMarks = useMemo(
    () => SUBJECT_PLANS.reduce((sum, plan) => sum + experimentsFor(plan).filter((r) => r.status === 'pending').length, 0),
    [],
  )
  const badges: Partial<Record<SectionId, ShellSection<SectionId>['badge']>> = {
    marks: pendingMarks ? { count: pendingMarks, tone: 'bg-warn/15 text-warn', label: 'marks pending' } : undefined,
    notices: unreadCount ? { count: unreadCount, tone: 'bg-pine text-pine-fg', label: 'unread' } : undefined,
  }

  const markRead = (id: string) => setReadIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Student · ${displayBatch}` }}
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
      {active === 'profile' && <ProfileSection profile={profile} session={session} />}
      {active === 'attendance' && <AttendanceSection />}
      {active === 'marks' && <MarksSection />}
      {active === 'notices' && (
        <NoticesSection
          readIds={readIds}
          votes={votes}
          onMarkRead={markRead}
          onMarkAllRead={() => setReadIds(new Set(NOTICES.map((n) => n.id)))}
          onVote={(noticeId, optionId) => {
            setVotes((prev) => ({ ...prev, [noticeId]: optionId }))
            markRead(noticeId)
          }}
        />
      )}
    </DashboardShell>
  )
}
