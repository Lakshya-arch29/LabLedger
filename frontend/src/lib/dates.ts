/** "Today" for the app. Semester data is compared against the real current date. */
export const TODAY = new Date()

/** Semester III (odd semester) runs July–December of the current academic year. */
export const SEMESTER_YEAR = TODAY.getMonth() >= 6 ? TODAY.getFullYear() : TODAY.getFullYear() - 1
export const ACADEMIC_YEAR = `${SEMESTER_YEAR}–${String((SEMESTER_YEAR + 1) % 100).padStart(2, '0')}`

/** A moment `days` before today at a fixed time of day. */
export function daysAgo(days: number, hours: number, minutes = 0) {
  const d = new Date(TODAY)
  d.setDate(d.getDate() - days)
  d.setHours(hours, minutes, 0, 0)
  return d
}

export function startOfDay(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date: Date, days: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function isOnOrBefore(a: Date, b: Date) {
  return startOfDay(a).getTime() <= startOfDay(b).getTime()
}

export function formatDate(date: Date) {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatShortDate(date: Date) {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

export function formatDateTime(date: Date) {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function formatRelative(date: Date, now: Date = new Date()) {
  const diffMs = now.getTime() - date.getTime()
  const minutes = Math.round(diffMs / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  const weeks = Math.round(days / 7)
  return weeks === 1 ? '1 wk ago' : `${weeks} wk ago`
}

export function formatWeekdayDate(date: Date) {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function formatDayMonth(date: Date) {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
}
