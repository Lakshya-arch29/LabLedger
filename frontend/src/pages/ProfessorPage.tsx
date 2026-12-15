import { useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ScheduleSection from '../components/professor/ScheduleSection'
import ClassesSection from '../components/professor/ClassesSection'
import ComposeNoticeSection from '../components/professor/ComposeNoticeSection'
import { BATCHES, PROFESSOR, type SentNotice } from '../data/professor'
import { NOTICES } from '../data/notices'

type SectionId = 'profile' | 'schedule' | 'classes' | 'notice'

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
    lede: 'Your practical sessions for the week. Select a session to see which experiments are done and which remain.',
  },
  {
    id: 'classes',
    index: '03',
    label: 'Assigned classes',
    title: 'Assigned classes',
    lede: 'Your batches and their students. Select a student to see their marks and how far behind schedule they are.',
  },
  {
    id: 'notice',
    index: '04',
    label: 'Send notice',
    title: 'Send a notice',
    lede: 'Message one or more of your batches. Attach manuals or add a poll; only the selected batches will see it.',
  },
]

// Notices this professor has already sent, taken from the shared notice feed.
const INITIAL_SENT: SentNotice[] = NOTICES.filter((n) => n.sender.name === PROFESSOR.shortName).map((n) => ({
  id: n.id,
  batches: [n.audience],
  title: n.title,
  body: n.body,
  attachments: (n.attachments ?? []).map((a) => ({ name: a.name, size: a.size })),
  poll: n.poll ? { question: n.poll.question, options: n.poll.options.map((o) => o.label), closesAt: n.poll.closesAt } : null,
  sentAt: n.sentAt,
}))

interface ProfessorPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function ProfessorPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: ProfessorPageProps) {
  const [active, setActive] = useState<SectionId>('profile')
  const [sent, setSent] = useState<SentNotice[]>(INITIAL_SENT)
  const displayName = session.user?.name || session.user?.username || PROFESSOR.fullName
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const displayFacultyId = session.user?.facultyId || PROFESSOR.facultyId

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Professor · ${displayFacultyId}` }}
      greetingName={displayName.replace('Prof. ', '').split(' ')[0]}
      navLabel="Professor sections"
      sections={SECTIONS}
      active={active}
      onSelect={setActive}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      {active === 'profile' && (
        <ProfileCard
          name={displayName}
          initials={displayInitials}
          idLine={displayFacultyId}
          tag={PROFESSOR.subjectCode}
          badge="Verified faculty"
          fields={[
            { label: 'Full name', value: displayName },
            { label: 'Faculty ID', value: displayFacultyId, mono: true },
            { label: 'Designation', value: PROFESSOR.designation },
            { label: 'Department', value: PROFESSOR.department },
            { label: 'Subject', value: PROFESSOR.subjectName, note: `${PROFESSOR.subjectCode} practicals · Semester III` },
            { label: 'Assigned batches', value: BATCHES.map((b) => b.id).join(', ') },
            { label: 'Phone', value: PROFESSOR.phone, mono: true },
            { label: 'Email', value: PROFESSOR.email },
            { label: 'Cabin', value: PROFESSOR.cabin },
            { label: 'Login ID', value: session.identifier, mono: true, note: 'Used for verification' },
          ]}
        />
      )}
      {active === 'schedule' && <ScheduleSection />}
      {active === 'classes' && <ClassesSection />}
      {active === 'notice' && <ComposeNoticeSection sent={sent} onSend={(n) => setSent((prev) => [n, ...prev])} />}
    </DashboardShell>
  )
}
