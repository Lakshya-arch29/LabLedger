import { useEffect, useState, type ReactNode } from 'react'
import { LogoMark, LogoType } from './Logo'
import ThemeToggle, { type ThemeMode } from './ThemeToggle'
import { ArrowLeftIcon } from './RoleIcons'
import { getPasswordChangeRequired, PASSWORD_CHANGE_EVENT } from '../lib/api'

export interface ShellSection<Id extends string> {
  id: Id
  index: string
  label: string
  title: string
  lede: string
  badge?: { count: number; tone: string; label: string }
}

interface DashboardShellProps<Id extends string> {
  user: { name: string; initials: string; caption: string }
  greetingName: string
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
  greetingName,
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
  const section = sections.find((s) => s.id === active)!
  const [passwordChangeRequired, setPasswordChangeRequiredState] = useState<boolean>(() =>
    getPasswordChangeRequired(),
  )
  const profileSection = sections.find((s) => s.id === 'profile')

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

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      <header className="sticky top-0 z-30 border-b border-rule bg-paper/90 backdrop-blur-sm">
        <div className="max-w-[1200px] mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3" role="img" aria-label="LabLedger">
            <LogoMark className="w-9" />
            <LogoType className="w-[104px] hidden sm:block" />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden md:flex items-center gap-3 pr-4 border-r border-rule">
              <span className="w-8 h-8 border border-rule bg-well flex items-center justify-center font-serif text-[13px] text-ink" aria-hidden="true">
                {user.initials}
              </span>
              <div className="leading-tight">
                <p className="text-[13px] text-ink">{user.name}</p>
                <p className="font-mono text-[10px] tracking-[0.08em] uppercase text-ink-faint">{user.caption}</p>
              </div>
            </div>
            {onOpenWorkbench && (
              <button
                type="button"
                onClick={onOpenWorkbench}
                className="h-9 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer"
              >
                API Workbench
              </button>
            )}
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={onSignOut}
              className="h-9 inline-flex items-center gap-1.5 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-8 lg:gap-12">
        <nav aria-label={navLabel} className="lg:sticky lg:top-28 lg:self-start">
          <p className="hidden lg:block mb-4 font-serif text-[22px] leading-tight text-ink">
            Hello, <span className="italic">{greetingName}</span>
          </p>
          <p className="hidden lg:block mb-3 font-mono text-[10px] tracking-[0.14em] uppercase text-ink-faint">Sections</p>
          <ul className="flex lg:flex-col overflow-x-auto border-b lg:border-b-0 border-rule">
            {sections.map((s) => {
              const isActive = s.id === active
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(s.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full flex items-baseline gap-3 px-4 lg:px-3 py-3 lg:py-2.5 text-left whitespace-nowrap transition-colors cursor-pointer
                      ${isActive ? 'text-ink lg:bg-paper' : 'text-ink-muted hover:text-ink'}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute bg-pine transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}
                        left-0 right-0 -bottom-px h-[2px] lg:right-auto lg:top-1.5 lg:bottom-1.5 lg:h-auto lg:w-[2px]`}
                    />
                    <span className={`font-mono text-[10.5px] ${isActive ? 'text-pine' : 'text-ink-faint'}`}>{s.index}</span>
                    <span className={`text-[14px] ${isActive ? 'font-medium' : ''}`}>{s.label}</span>
                    {s.badge && (
                      <span
                        className={`ml-auto self-center min-w-5 h-5 px-1.5 inline-flex items-center justify-center font-mono text-[10.5px] ${s.badge.tone}`}
                        aria-label={`${s.badge.count} ${s.badge.label}`}
                      >
                        {s.badge.count}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <main key={section.id} className="reveal min-w-0">
          {passwordChangeRequired && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-warn/45 bg-warn/10 text-ink"
            >
              <p className="text-[13px]">
                <span className="font-mono text-[10.5px] tracking-[0.1em] uppercase text-warn mr-2">Action required</span>
                You are still using your temporary password (same as your username). Please change it to keep your account secure.
              </p>
              {profileSection && active !== profileSection.id && (
                <button
                  type="button"
                  onClick={() => onSelect(profileSection.id)}
                  className="h-8 px-3 border border-warn/60 bg-paper text-[12px] font-medium text-ink hover:bg-well transition-colors cursor-pointer whitespace-nowrap"
                >
                  Change password
                </button>
              )}
            </div>
          )}
          <div className="mb-7">
            <p className="font-mono text-[10.5px] tracking-[0.14em] uppercase text-ink-faint">
              {section.index} — {section.label}
            </p>
            <h1 className="mt-2 font-serif text-[34px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink">{section.title}</h1>
            <p className="mt-2 text-[14px] text-ink-muted max-w-[60ch]">{section.lede}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
