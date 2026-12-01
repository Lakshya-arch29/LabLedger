import { MoonIcon, SunIcon } from './RoleIcons'

export type ThemeMode = 'light' | 'dark'

export default function ThemeToggle({
  theme,
  onToggle,
  className = '',
}: {
  theme: ThemeMode
  onToggle: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      className={`h-9 inline-flex items-center gap-2 px-3 border border-rule bg-paper/90 text-ink-muted hover:text-ink transition-colors cursor-pointer ${className}`}
    >
      {theme === 'light' ? <MoonIcon className="w-3.5 h-3.5" /> : <SunIcon className="w-3.5 h-3.5" />}
      <span className="font-mono text-[10px] uppercase tracking-[0.1em]">{theme === 'light' ? 'Dark' : 'Light'}</span>
    </button>
  )
}
