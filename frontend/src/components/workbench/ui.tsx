import type { ReactNode } from 'react'

export const inputCls =
  'h-9 w-full px-3 bg-canvas/70 border border-rule text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-pine'

export const btnPrimaryCls =
  'h-9 px-4 bg-pine text-pine-fg text-[12.5px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer'

export const btnSecondaryCls =
  'h-9 px-3 border border-rule bg-paper text-[12.5px] text-ink hover:bg-well disabled:opacity-50 transition-colors cursor-pointer'

export function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="bg-paper border border-rule">
      <div className="px-5 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-[20px] leading-tight text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-ink-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block mb-1 font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{label}</span>
      {children}
    </label>
  )
}

export function StatusBanner({
  error,
  success,
  onClear,
}: {
  error: string | null
  success: string | null
  onClear: () => void
}) {
  if (!error && !success) return null
  return (
    <div
      className={`px-4 py-3 border text-[13px] flex items-center justify-between gap-3 ${
        error ? 'border-bad/40 bg-bad/10 text-bad' : 'border-good/40 bg-good/10 text-good'
      }`}
    >
      <span>{error ?? success}</span>
      <button type="button" onClick={onClear} className="font-mono text-[11px] uppercase underline cursor-pointer">
        Dismiss
      </button>
    </div>
  )
}
