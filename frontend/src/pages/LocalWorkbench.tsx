import { useMemo, useState, type FormEvent } from 'react'
import { LogoMark, LogoType } from '../components/Logo'
import ThemeToggle, { type ThemeMode } from '../components/ThemeToggle'
import HodRegistryTab from '../components/workbench/HodRegistryTab'
import SessionsExperimentsTab from '../components/workbench/SessionsExperimentsTab'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import StudentPortalTab from '../components/workbench/StudentPortalTab'
import { StatusBanner, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/workbench/ui'
import { api } from '../lib/api'
import type { RoleId, VerifiedSession } from '../types/auth'

type TabId = 'hod' | 'sessions' | 'attendance' | 'marks' | 'student'

interface TabDef {
  id: TabId
  label: string
  caption: string
  roles: RoleId[]
}

const ALL_TABS: TabDef[] = [
  {
    id: 'hod',
    label: '01 · HOD & Setup',
    caption: 'Users, profiles, labs, batches & subjects',
    roles: ['hod'],
  },
  {
    id: 'sessions',
    label: '02 · Sessions & Experiments',
    caption: 'Schedule labs and manage experiments',
    roles: ['hod', 'professor', 'lab_assistant'],
  },
  {
    id: 'attendance',
    label: '03 · Attendance',
    caption: 'Roster, mark/update attendance & batch summary',
    roles: ['hod', 'professor', 'lab_assistant'],
  },
  {
    id: 'marks',
    label: '04 · Marks & Audit',
    caption: 'Bulk/single marks entry & audit history',
    roles: ['hod', 'professor', 'lab_assistant'],
  },
  {
    id: 'student',
    label: '05 · Student View',
    caption: 'Sessions, attendance %, marks & remaining',
    roles: ['hod', 'professor', 'lab_assistant', 'student'],
  },
]

interface LocalWorkbenchProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onSignOut: () => void
}

export default function LocalWorkbench({
  session,
  theme,
  onToggleTheme,
  onSignOut,
}: LocalWorkbenchProps) {
  const visibleTabs = useMemo(
    () => ALL_TABS.filter((t) => t.roles.includes(session.role.id)),
    [session.role.id],
  )

  const [activeTab, setActiveTab] = useState<TabId>(() => visibleTabs[0]?.id ?? 'student')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [showChangePassword, setShowChangePassword] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  const handleError = (err: unknown) => {
    setSuccess(null)
    setError(err instanceof Error ? err.message : String(err))
  }

  const handleSuccess = (msg: string) => {
    setError(null)
    setSuccess(msg)
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    if (changingPassword) return
    setChangingPassword(true)
    try {
      const res = await api.changePassword({ oldPassword, newPassword })
      setOldPassword('')
      setNewPassword('')
      setShowChangePassword(false)
      handleSuccess(res.message)
    } catch (err) {
      handleError(err)
    } finally {
      setChangingPassword(false)
    }
  }

  const currentTab = visibleTabs.find((t) => t.id === activeTab) ?? visibleTabs[0]
  const signedInLabel = `${session.user?.name || session.user?.username || session.identifier} · ${session.user?.role ?? session.role.label}`

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur-sm">
        <div className="max-w-[1280px] mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LogoMark className="w-9" />
            <LogoType className="w-[104px] hidden sm:block" />
            <span className="hidden md:inline-block ml-2 px-2 py-0.5 border border-pine/40 bg-pine/10 text-pine font-mono text-[10px] uppercase tracking-[0.1em]">
              {signedInLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowChangePassword((prev) => !prev)}
              className={btnSecondaryCls}
            >
              Change Password
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button type="button" onClick={onSignOut} className={btnSecondaryCls}>
              Sign out
            </button>
          </div>
        </div>

        <nav aria-label="Workbench sections" className="max-w-[1280px] mx-auto px-5 sm:px-8 border-t border-rule/70">
          <ul className="flex overflow-x-auto gap-1 py-1.5">
            {visibleTabs.map((t) => {
              const active = t.id === currentTab.id
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id)
                      setError(null)
                      setSuccess(null)
                    }}
                    className={`px-3.5 py-2 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-pine text-pine-fg font-medium'
                        : 'text-ink-muted hover:text-ink hover:bg-well'
                    }`}
                  >
                    {t.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>

      <main className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 space-y-6">
        {showChangePassword && (
          <form
            onSubmit={handleChangePassword}
            className="border border-rule bg-paper p-5 flex flex-wrap items-end gap-4"
          >
            <div className="flex-1 min-w-[200px]">
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-faint mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className={inputCls}
                placeholder="Current password"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-faint mb-1.5">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
                placeholder="New password"
              />
            </div>
            <div className="flex items-center gap-2">
              <button type="submit" disabled={changingPassword} className={btnPrimaryCls}>
                {changingPassword ? 'Saving…' : 'Update Password'}
              </button>
              <button
                type="button"
                onClick={() => setShowChangePassword(false)}
                className={btnSecondaryCls}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div>
          <h1 className="font-serif text-[28px] leading-tight text-ink">{currentTab.label}</h1>
          <p className="mt-1 text-[13.5px] text-ink-muted">{currentTab.caption}</p>
        </div>

        <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />

        {currentTab.id === 'hod' && <HodRegistryTab onSuccess={handleSuccess} onError={handleError} />}
        {currentTab.id === 'sessions' && (
          <SessionsExperimentsTab session={session} onSuccess={handleSuccess} onError={handleError} />
        )}
        {currentTab.id === 'attendance' && (
          <AttendanceTab session={session} onSuccess={handleSuccess} onError={handleError} />
        )}
        {currentTab.id === 'marks' && (
          <MarksAuditTab session={session} onSuccess={handleSuccess} onError={handleError} />
        )}
        {currentTab.id === 'student' && <StudentPortalTab session={session} onError={handleError} />}
      </main>
    </div>
  )
}
