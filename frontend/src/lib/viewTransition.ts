/** Runs a DOM state update inside the browser View Transition API when supported. */
export function withViewTransition(update: () => void): void {
  if (
    typeof document !== 'undefined' &&
    'startViewTransition' in document &&
    typeof (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition ===
      'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    ;(document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(update)
  } else {
    update()
  }
}

/** Local calendar date YYYY-MM-DD (never UTC shifted). */
export function localTodayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function isFutureIsoDate(isoDate: string): boolean {
  return isoDate.slice(0, 10) > localTodayIso()
}

export function isTodayIsoDate(isoDate: string): boolean {
  return isoDate.slice(0, 10) === localTodayIso()
}

export function formatShortIso(isoDate: string): { day: string; date: string } {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  return {
    day: dt.toLocaleDateString('en-US', { weekday: 'short' }),
    date: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }
}
