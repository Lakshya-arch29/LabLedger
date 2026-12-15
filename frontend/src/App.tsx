import { useEffect, useState } from 'react'
import AccessPage, { formatLedgerTimestamp } from './pages/AccessPage'
import StudentPage from './pages/StudentPage'
import ProfessorPage from './pages/ProfessorPage'
import HodPage from './pages/HodPage'
import LabAssistantPage from './pages/LabAssistantPage'
import LocalWorkbench from './pages/LocalWorkbench'
import type { ThemeMode } from './components/ThemeToggle'
import { api, getAuthToken, setAuthToken, setUnauthorizedHandler } from './lib/api'
import { roleConfigForBackendRole, type VerifiedSession } from './types/auth'

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'light'
    const saved = window.localStorage.getItem('labledger-theme')
    return saved === 'dark' ? 'dark' : 'light'
  })
  const [view, setView] = useState<'role' | 'workbench'>('role')
  const [session, setSession] = useState<VerifiedSession | null>(null)
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(() => Boolean(getAuthToken()))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('labledger-theme', theme)
  }, [theme])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null)
      setView('role')
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      setIsCheckingSession(false)
      return
    }

    let cancelled = false
    api
      .me()
      .then((me) => {
        if (cancelled) return
        setSession({
          role: roleConfigForBackendRole(me.role),
          identifier: me.rollNo || me.facultyId || me.staffId || me.username,
          verifiedAt: formatLedgerTimestamp(new Date()),
          ledgerToken: `JWT · ${me.role}`,
          accessToken: token,
          user: me,
        })
      })
      .catch(() => {
        if (cancelled) return
        setAuthToken(null)
        setSession(null)
      })
      .finally(() => {
        if (!cancelled) setIsCheckingSession(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  const handleSignOut = () => {
    setAuthToken(null)
    setSession(null)
    setView('role')
  }

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center font-mono text-[12px] tracking-[0.08em] uppercase text-ink-muted">
        Verifying session…
      </div>
    )
  }

  if (!session) {
    return (
      <AccessPage
        theme={theme}
        onToggleTheme={toggleTheme}
        session={session}
        onVerified={(verified) => {
          setSession(verified)
          setView('role')
        }}
        onSignOut={handleSignOut}
      />
    )
  }

  if (view === 'workbench') {
    return (
      <LocalWorkbench
        session={session}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenRoleView={() => setView('role')}
        onSignOut={handleSignOut}
      />
    )
  }

  if (session.role.id === 'hod') {
    return (
      <HodPage
        session={session}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenWorkbench={() => setView('workbench')}
        onSignOut={handleSignOut}
      />
    )
  }
  if (session.role.id === 'student') {
    return (
      <StudentPage
        session={session}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenWorkbench={() => setView('workbench')}
        onSignOut={handleSignOut}
      />
    )
  }
  if (session.role.id === 'lab_assistant') {
    return (
      <LabAssistantPage
        session={session}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenWorkbench={() => setView('workbench')}
        onSignOut={handleSignOut}
      />
    )
  }
  return (
    <ProfessorPage
      session={session}
      theme={theme}
      onToggleTheme={toggleTheme}
      onOpenWorkbench={() => setView('workbench')}
      onSignOut={handleSignOut}
    />
  )
}
