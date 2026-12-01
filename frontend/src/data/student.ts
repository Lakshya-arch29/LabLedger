import { SEMESTER_YEAR, TODAY } from '../lib/dates'

export interface StudentProfile {
  fullName: string
  initials: string
  rollNo: string
  semester: string
  department: string
  division: string
  batch: string
  phone: string
  email: string
}

export const STUDENT_PROFILE: StudentProfile = {
  fullName: 'Lakshya Sharma',
  initials: 'LS',
  rollNo: '23CE1042',
  semester: 'III',
  department: 'Computer Engineering',
  division: 'C',
  batch: 'COMP-C3',
  phone: '+91 98201 45763',
  email: 'lakshya.sharma@college.edu.in',
}

/* ------------------------------------------------------------------ */
/* Semester III calendar: begins July of the current academic year    */
/* ------------------------------------------------------------------ */

export type MonthId = 'jul' | 'aug' | 'sep' | 'oct' | 'nov' | 'dec'

const SEMESTER_MONTHS: { id: MonthId; label: string; full: string; year: number; month: number }[] = (
  [
    ['jul', 'Jul', 'July'],
    ['aug', 'Aug', 'August'],
    ['sep', 'Sep', 'September'],
    ['oct', 'Oct', 'October'],
    ['nov', 'Nov', 'November'],
    ['dec', 'Dec', 'December'],
  ] as const
).map(([id, label, name], i) => ({ id, label, full: `${name} ${SEMESTER_YEAR}`, year: SEMESTER_YEAR, month: 6 + i }))

export interface SubjectAttendance {
  code: string
  name: string
  /** Full-month [conducted, attended] sessions */
  monthly: Record<MonthId, [number, number]>
}

export const ATTENDANCE: SubjectAttendance[] = [
  {
    code: 'Maths-III',
    name: 'Engineering Mathematics III',
    monthly: { jul: [8, 7], aug: [12, 10], sep: [12, 10], oct: [10, 8], nov: [11, 9], dec: [8, 7] },
  },
  {
    code: 'DBMS',
    name: 'Database Management Systems',
    monthly: { jul: [6, 5], aug: [10, 7], sep: [10, 7], oct: [9, 6], nov: [10, 7], dec: [6, 5] },
  },
  {
    code: 'DLDCA',
    name: 'Digital Logic & Computer Architecture',
    monthly: { jul: [6, 3], aug: [10, 6], sep: [10, 5], oct: [8, 5], nov: [9, 5], dec: [6, 3] },
  },
  {
    code: 'DSUJ',
    name: 'Data Structures using Java',
    monthly: { jul: [8, 7], aug: [12, 11], sep: [11, 10], oct: [10, 9], nov: [11, 10], dec: [8, 7] },
  },
  {
    code: 'UHV',
    name: 'Universal Human Values',
    monthly: { jul: [4, 3], aug: [6, 4], sep: [6, 4], oct: [5, 3], nov: [6, 4], dec: [4, 3] },
  },
]

export interface ActiveMonth {
  id: MonthId
  label: string
  full: string
  year: number
  /** 0-based calendar month */
  month: number
  /** True for the month that is still in progress */
  toDate: boolean
}

export interface SessionDay {
  date: Date
  present: boolean
  /** False when the session is scheduled later this month */
  held: boolean
}

// Deterministic pseudo-random sequence so the same days are shown on every visit.
function seeded(seedText: string) {
  let seed = 0
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

const sessionCache = new Map<string, SessionDay[]>()

/** Every session of a subject in a month, with presence, derived from the monthly totals. */
export function sessionsFor(subject: SubjectAttendance, monthId: MonthId, today: Date = TODAY): SessionDay[] {
  const key = `${subject.code}-${monthId}-${today.toDateString()}`
  const cached = sessionCache.get(key)
  if (cached) return cached

  const m = SEMESTER_MONTHS.find((x) => x.id === monthId)!
  const [count, attended] = subject.monthly[monthId]
  const daysInMonth = new Date(m.year, m.month + 1, 0).getDate()

  // Teaching days: Monday to Saturday.
  const candidates: Date[] = []
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(m.year, m.month, d)
    if (date.getDay() !== 0) candidates.push(date)
  }

  // Spread the month's sessions evenly, offset per subject so subjects fall on different days.
  const offset = (ATTENDANCE.indexOf(subject) * 0.37) % 1
  const picked = new Set<number>()
  for (let k = 0; k < count; k++) {
    let idx = Math.min(candidates.length - 1, Math.floor(((k + offset) * candidates.length) / count))
    while (picked.has(idx) && idx < candidates.length - 1) idx++
    picked.add(idx)
  }
  const dates = [...picked].sort((x, y) => x - y).map((i) => candidates[i])

  // Choose which sessions were missed.
  const rand = seeded(key)
  const order = dates.map((_, i) => i).sort(() => rand() - 0.5)
  const absent = new Set(order.slice(0, count - attended))

  const todayEnd = new Date(today)
  todayEnd.setHours(23, 59, 59, 999)
  const sessions = dates.map((date, i) => ({ date, present: !absent.has(i), held: date <= todayEnd }))
  sessionCache.set(key, sessions)
  return sessions
}

/** Months of the current semester from July up to the current month. */
export function getActiveMonths(today: Date = TODAY): ActiveMonth[] {
  const months: ActiveMonth[] = []
  for (const m of SEMESTER_MONTHS) {
    const start = new Date(m.year, m.month, 1)
    const end = new Date(m.year, m.month + 1, 0, 23, 59, 59)
    if (today < start) break
    const anyHeld = ATTENDANCE.some((s) => sessionsFor(s, m.id, today).some((x) => x.held))
    if (anyHeld) months.push({ id: m.id, label: m.label, full: m.full, year: m.year, month: m.month, toDate: today <= end })
  }
  return months
}

export type AttendanceStatus = 'good' | 'warn' | 'bad'

export function attendanceStatus(percent: number): AttendanceStatus {
  if (percent >= 75) return 'good'
  if (percent >= 60) return 'warn'
  return 'bad'
}

export function totalsFor(subject: SubjectAttendance, months: ActiveMonth[], month: MonthId | 'all') {
  const selected = month === 'all' ? months : months.filter((m) => m.id === month)
  let conducted = 0
  let attended = 0
  for (const m of selected) {
    for (const session of sessionsFor(subject, m.id)) {
      if (!session.held) continue
      conducted++
      if (session.present) attended++
    }
  }
  const percent = conducted === 0 ? 0 : (attended / conducted) * 100
  return { conducted, attended, percent }
}
