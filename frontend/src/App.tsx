import { useEffect, useState } from 'react'
import AccessPage from './pages/AccessPage'
import StudentPage from './pages/StudentPage'
import ProfessorPage from './pages/ProfessorPage'
import HodPage from './pages/HodPage'
import LabAssistantPage from './pages/LabAssistantPage'
import type { ThemeMode } from './components/ThemeToggle'
import type { VerifiedSession } from './types/auth'

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light'
    const saved = window.localStorage.getItem('labledger-theme')
    return saved === 'dark' ? 'dark' : 'light'
  })
  const [session, setSession] = useState<VerifiedSession | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('labledger-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  // Verified users land on their role's page.
  if (session?.role.id === 'hod') {
    return <HodPage session={session} theme={theme} onToggleTheme={toggleTheme} onSignOut={() => setSession(null)} />
  }
  if (session?.role.id === 'student') {
    return <StudentPage session={session} theme={theme} onToggleTheme={toggleTheme} onSignOut={() => setSession(null)} />
  }
  if (session?.role.id === 'lab_assistant') {
    return <LabAssistantPage session={session} theme={theme} onToggleTheme={toggleTheme} onSignOut={() => setSession(null)} />
  }
  if (session?.role.id === 'professor') {
    return <ProfessorPage session={session} theme={theme} onToggleTheme={toggleTheme} onSignOut={() => setSession(null)} />
  }

  return (
    <AccessPage
      theme={theme}
      onToggleTheme={toggleTheme}
      session={session}
      onVerified={setSession}
      onSignOut={() => setSession(null)}
    />
  )
}
