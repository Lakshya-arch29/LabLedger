import { useEffect, useState } from 'react'
import AccessPage from './pages/AccessPage'
import StudentPage from './pages/StudentPage'
import ProfessorPage from './pages/ProfessorPage'
import HodPage from './pages/HodPage'
import LabAssistantPage from './pages/LabAssistantPage'
import LocalWorkbench from './pages/LocalWorkbench'
import type { ThemeMode } from './components/ThemeToggle'
import type { VerifiedSession } from './types/auth'

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light'
    const saved = window.localStorage.getItem('labledger-theme')
    return saved === 'dark' ? 'dark' : 'light'
  })
  const [mode, setMode] = useState<'workbench' | 'mock'>('workbench')
  const [session, setSession] = useState<VerifiedSession | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('labledger-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  if (mode === 'workbench') {
    return (
      <LocalWorkbench
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenMockDemo={() => setMode('mock')}
      />
    )
  }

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
    <div>
      <div className="fixed top-4 left-4 z-30">
        <button
          type="button"
          onClick={() => setMode('workbench')}
          className="h-9 px-3 border border-rule bg-paper/90 backdrop-blur-sm text-[12px] text-ink hover:bg-well transition-colors cursor-pointer"
        >
          ← Back to Live API Workbench
        </button>
      </div>
      <AccessPage
        theme={theme}
        onToggleTheme={toggleTheme}
        session={session}
        onVerified={setSession}
        onSignOut={() => setSession(null)}
      />
    </div>
  )
}
