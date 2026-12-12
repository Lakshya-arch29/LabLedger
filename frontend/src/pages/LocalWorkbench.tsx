import { useState } from 'react'
import { LogoMark, LogoType } from '../components/Logo'
import ThemeToggle, { type ThemeMode } from '../components/ThemeToggle'
import HodRegistryTab from '../components/workbench/HodRegistryTab'
import SessionsExperimentsTab from '../components/workbench/SessionsExperimentsTab'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import StudentPortalTab from '../components/workbench/StudentPortalTab'
import { StatusBanner, btnSecondaryCls } from '../components/workbench/ui'

type TabId = 'hod' | 'sessions' | 'attendance' | 'marks' | 'student'

const TABS: { id: TabId; label: string; caption: string }[] = [
  { id: 'hod', label: '01 · HOD & Setup', caption: 'Users, profiles, labs, batches & subjects' },
  { id: 'sessions', label: '02 · Sessions & Experiments', caption: 'Schedule labs and manage experiments' },
  { id: 'attendance', label: '03 · Attendance', caption: 'Roster, mark/update attendance & batch summary' },
  { id: 'marks', label: '04 · Marks & Audit', caption: 'Bulk/single marks entry & audit history' },
  { id: 'student', label: '05 · Student View', caption: 'Sessions, attendance %, marks & remaining' },
]

interface LocalWorkbenchProps {
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenMockDemo: () => void
}

export default function LocalWorkbench({ theme, onToggleTheme, onOpenMockDemo }: LocalWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<TabId>('hod')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleError = (err: unknown) => {
    setSuccess(null)
    setError(err instanceof Error ? err.message : String(err))
  }

  const handleSuccess = (msg: string) => {
    setError(null)
    setSuccess(msg)
  }

  const currentTab = TABS.find((t) => t.id === activeTab)!

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur-sm">
        <div className="max-w-[1280px] mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LogoMark className="w-9" />
            <LogoType className="w-[104px] hidden sm:block" />
            <span className="hidden md:inline-block ml-2 px-2 py-0.5 border border-pine/40 bg-pine/10 text-pine font-mono text-[10px] uppercase tracking-[0.1em]">
              Live Local API · No Login
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button type="button" onClick={onOpenMockDemo} className={btnSecondaryCls}>
              Mock Sign-In UI
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>

        <nav aria-label="Workbench sections" className="max-w-[1280px] mx-auto px-5 sm:px-8 border-t border-rule/70">
          <ul className="flex overflow-x-auto gap-1 py-1.5">
            {TABS.map((t) => {
              const active = t.id === activeTab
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
        <div>
          <h1 className="font-serif text-[28px] leading-tight text-ink">{currentTab.label}</h1>
          <p className="mt-1 text-[13.5px] text-ink-muted">{currentTab.caption}</p>
        </div>

        <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />

        {activeTab === 'hod' && <HodRegistryTab onSuccess={handleSuccess} onError={handleError} />}
        {activeTab === 'sessions' && <SessionsExperimentsTab onSuccess={handleSuccess} onError={handleError} />}
        {activeTab === 'attendance' && <AttendanceTab onSuccess={handleSuccess} onError={handleError} />}
        {activeTab === 'marks' && <MarksAuditTab onSuccess={handleSuccess} onError={handleError} />}
        {activeTab === 'student' && <StudentPortalTab onError={handleError} />}
      </main>
    </div>
  )
}
