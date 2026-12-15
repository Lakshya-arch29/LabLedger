import { useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ViewSection from '../components/hod/ViewSection'
import { OverviewSection } from '../components/hod/DepartmentSection'
import AccountsSection, { type Account } from '../components/hod/AccountsSection'
import AuditSection from '../components/hod/AuditSection'
import { HOD } from '../data/hod'
import { BATCHES } from '../data/professor'

type SectionId = 'profile' | 'overview' | 'view' | 'accounts' | 'audit'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'profile', index: '01', label: 'Profile', title: 'Your profile', lede: 'Your details as recorded by the department.' },
  { id: 'overview', index: '02', label: 'Overview', title: 'Department overview', lede: 'Department-wide figures across every batch, subject and lab.' },
  { id: 'view', index: '03', label: 'View', title: 'Batches, labs and students', lede: 'Open a batch to see its labs, professors and assistants, then month-wise attendance, students who are behind, and any student in full.' },
  { id: 'accounts', index: '04', label: 'Accounts', title: 'Create accounts', lede: 'Create sign-in accounts for professors, lab assistants and students, then hand each person their ID and password.' },
  { id: 'audit', index: '05', label: 'Audit trail', title: 'Audit trail', lede: 'Every attendance and marks change made by lab assistants, with the reason where one was given.' },
]

interface HodPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function HodPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: HodPageProps) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [active, setActive] = useState<SectionId>('profile')
  const displayName = session.user?.name || session.user?.username || HOD.fullName
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: 'Head of Department' }}
      greetingName={displayName.replace('Dr. ', '')}
      navLabel="HOD sections"
      sections={SECTIONS}
      active={active}
      onSelect={setActive}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      {active === 'overview' && (
        <OverviewSection />
      )}
      {active === 'view' && <ViewSection />}
      {active === 'accounts' && <AccountsSection accounts={accounts} onCreate={(a) => setAccounts((prev) => [a, ...prev])} />}
      {active === 'audit' && <AuditSection />}
      {active === 'profile' && (
        <ProfileCard
          name={displayName}
          initials={displayInitials}
          idLine={session.user?.username || HOD.hodId}
          tag="HOD"
          badge="Verified admin"
          fields={[
            { label: 'Full name', value: displayName },
            { label: 'Username', value: session.user?.username || HOD.hodId, mono: true },
            { label: 'Designation', value: HOD.designation },
            { label: 'Department', value: HOD.department },
            { label: 'Batches overseen', value: BATCHES.map((b) => b.id).join(', ') },
            { label: 'Phone', value: HOD.phone, mono: true },
            { label: 'Email', value: HOD.email },
            { label: 'Cabin', value: HOD.cabin },
            { label: 'Login ID', value: session.identifier, mono: true, note: 'Used for verification' },
          ]}
        />
      )}
    </DashboardShell>
  )
}
