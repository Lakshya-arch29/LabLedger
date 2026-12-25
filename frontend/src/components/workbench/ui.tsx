import type { ReactNode } from 'react'

export const inputCls =
  'h-10 w-full px-3 rounded-[10px] bg-canvas border border-rule-strong text-[13.5px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-pine'

export const btnPrimaryCls =
  'h-10 px-4 rounded-[10px] bg-pine text-pine-fg text-[13px] font-semibold hover:bg-pine-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer'

export const btnSecondaryCls =
  'h-10 px-3.5 rounded-[10px] border border-rule-strong bg-well text-[13px] font-medium text-ink hover:border-pine hover:text-pine disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer'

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
    <section className="bg-paper border border-rule rounded-[16px] overflow-hidden">
      <div className="px-5 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>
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
      <span className="block mb-1.5 text-[12px] font-medium text-ink-muted">{label}</span>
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
      className={`mb-5 px-4 py-3 rounded-[12px] border text-[13px] flex items-center justify-between gap-3 ${
        error ? 'border-bad/40 bg-bad/10 text-bad' : 'border-good/40 bg-good/10 text-good'
      }`}
    >
      <span>{error ?? success}</span>
      <button type="button" onClick={onClear} className="text-[12px] font-semibold underline cursor-pointer">
        Dismiss
      </button>
    </div>
  )
}
