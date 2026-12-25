import { useEffect, useState, type ReactNode } from 'react'
import { LogoMark } from './Logo'
import ThemeToggle, { type ThemeMode } from './ThemeToggle'
import { ArrowLeftIcon } from './RoleIcons'
import { getPasswordChangeRequired, PASSWORD_CHANGE_EVENT } from '../lib/api'
import { withViewTransition } from '../lib/viewTransition'

export interface ShellSection<Id extends string> {
  id: Id
  label: string
  title: string
  lede?: string
  badge?: { count: number; tone: string; label: string }
}

interface DashboardShellProps<Id extends string> {
  user: { name: string; initials: string; caption: string }
  greetingName?: string
  navLabel: string
  sections: ShellSection<Id>[]
  active: Id
  onSelect: (id: Id) => void
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
  children: ReactNode
}

export default function DashboardShell<Id extends string>({
  user,
  navLabel,
  sections,
  active,
  onSelect,
  theme,
  onToggleTheme,
  onOpenWorkbench,
  onSignOut,
  children,
}: DashboardShellProps<Id>) {
  const section = sections.find((s) => s.id === active) ?? sections[0]
  const [mobileOpen, setMobileOpen] = useState(false)
  const [passwordChangeRequired, setPasswordChangeRequiredState] = useState<boolean>(() =>
    getPasswordChangeRequired(),
  )
  const aboutSection = sections.find((s) => s.id === 'profile' || s.id === 'about')

  useEffect(() => {
    const sync = () => setPasswordChangeRequiredState(getPasswordChangeRequired())
    window.addEventListener(PASSWORD_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(PASSWORD_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [active])

  function handleSelect(id: Id) {
    setMobileOpen(false)
    withViewTransition(() => onSelect(id))
  }

  return (
    <div className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-[242px_minmax(0,1fr)]">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        aria-label={navLabel}
        className={`fixed lg:sticky top-0 left-0 h-dvh w-[242px] bg-paper border-r border-rule px-3.5 py-5 flex flex-col justify-between z-40 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => handleSelect(sections[0].id)}
            className="w-full flex items-center gap-2.5 px-2 text-left cursor-pointer"
          >
            <span className="inline-flex items-center justify-center rounded-[10px] bg-[#F5F6F9] px-1.5 py-1 shrink-0">
              <LogoMark className="w-7" />
            </span>
            <span className="text-[19px] font-bold tracking-[-0.03em] text-ink">LabLedger</span>
          </button>

          <nav className="space-y-1">
            {sections.map((s) => {
              const isActive = s.id === active
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelect(s.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-[13.5px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-pine-tint text-pine font-semibold'
                      : 'text-ink-muted hover:bg-well hover:text-ink font-medium'
                  }`}
                >
                  <span className="truncate">{s.label}</span>
                  {s.badge && (
                    <span
                      className={`min-w-5 h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-semibold font-mono ${s.badge.tone}`}
                      aria-label={`${s.badge.count} ${s.badge.label}`}
                    >
                      {s.badge.count}
                    </span>
                  )}
                  {(s.id === 'profile' || s.id === 'about') && passwordChangeRequired && !s.badge && (
                    <span className="w-2 h-2 rounded-full bg-warn shrink-0" title="Password change required" />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-rule">
          <div className="px-2">
            <p className="text-[13px] font-semibold text-ink truncate">{user.name}</p>
            <p className="text-[12px] text-pine font-medium truncate">{user.caption}</p>
          </div>
          {onOpenWorkbench && (
            <button
              type="button"
              onClick={onOpenWorkbench}
              className="w-full h-9 px-3 rounded-[10px] border border-rule-strong bg-well text-[12.5px] font-medium text-ink-muted hover:text-ink hover:border-pine transition-colors cursor-pointer"
            >
              API Workbench
            </button>
          )}
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} className="flex-1 rounded-[10px] justify-center" />
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="h-9 px-3 rounded-[10px] border border-rule-strong bg-well inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted hover:text-ink hover:border-pine transition-colors cursor-pointer"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 h-16 px-5 sm:px-8 bg-canvas/90 backdrop-blur-md border-b border-rule flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden h-9 w-9 rounded-[10px] border border-rule-strong bg-paper inline-flex items-center justify-center text-ink cursor-pointer"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.025em] text-ink truncate">
              {section.title}
            </h1>
          </div>
          <span className="hidden sm:inline-block text-[12px] font-semibold px-3 py-1 rounded-full bg-pine-tint text-pine whitespace-nowrap">
            {user.caption}
          </span>
        </header>

        {passwordChangeRequired && (
          <div
            role="alert"
            className="px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-warn/12 border-b border-warn/30 text-[13px] text-warn"
          >
            <span className="font-medium">
              You are still using your temporary password (same as your username). Please change it to secure your account.
            </span>
            {aboutSection && active !== aboutSection.id && (
              <button
                type="button"
                onClick={() => handleSelect(aboutSection.id)}
                className="underline font-semibold cursor-pointer"
              >
                Change password
              </button>
            )}
          </div>
        )}

        <main key={section.id} className="reveal flex-1 px-5 sm:px-8 py-7 max-w-[1160px] w-full">
          {section.lede && <p className="mb-6 text-[14px] text-ink-muted max-w-[65ch]">{section.lede}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
