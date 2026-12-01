import { BATCHES, getBatchStudents, sessionsForBatch, sessionsWithBaseAttendance, type Batch } from './professor'
import { SUBJECT_PLANS, type Staff } from './experiments'
import { getAttendance } from './ledgerStore'
import { TODAY, isOnOrBefore, startOfDay } from '../lib/dates'

export const HOD = {
  fullName: 'Dr. M. Nadkarni',
  initials: 'MN',
  hodId: 'HOD-COMP-01',
  designation: 'Professor & Head of Department',
  department: 'Computer Engineering',
  cabin: 'HOD Office, Block B, 1st Floor',
  phone: '+91 98220 10045',
  email: 'm.nadkarni@college.edu.in',
}

export interface AssistantOverview {
  staff: Staff
  labs: string[]
  batches: Batch[]
  subjects: string[]
  held: number
  recorded: number
  overdueMarks: number
  todayBatches: Batch[]
}

/** Every lab assistant in the department, with the batches they run and how up to date their records are. */
export function assistantOverviews(): AssistantOverview[] {
  const staff = new Map<string, Staff>()
  SUBJECT_PLANS.forEach((p) => staff.set(p.assistant.id, p.assistant))
  BATCHES.forEach((b) => staff.set(b.assistant.id, b.assistant))
  const today = startOfDay(TODAY)

  return [...staff.values()].map((s) => {
    const batches = BATCHES.filter((b) => b.assistant.id === s.id)
    const plans = SUBJECT_PLANS.filter((p) => p.assistant.id === s.id)
    const labs = [...new Set([...batches.map((b) => b.lab), ...plans.map((p) => p.lab)])]
    let held = 0
    let recorded = 0
    let overdueMarks = 0
    for (const b of batches) {
      const past = sessionsWithBaseAttendance(b)
      held += past.length
      recorded += past.length
      // Today's session counts once attendance is recorded.
      const todays = sessionsForBatch(b).find((x) => x.date.getTime() === today.getTime())
      if (todays) {
        held += 1
        if (getAttendance(todays.id)) recorded += 1
      }
      overdueMarks += getBatchStudents(b).reduce((n, st) => n + st.pending, 0)
    }
    return {
      staff: s,
      labs,
      batches,
      subjects: plans.map((p) => p.code),
      held,
      recorded,
      overdueMarks,
      todayBatches: batches.filter((b) => b.weekday === TODAY.getDay()),
    }
  })
}

export function departmentTotals() {
  const students = BATCHES.flatMap((b) => getBatchStudents(b))
  const avgAttendance = students.reduce((s, x) => s + x.percent, 0) / students.length
  return {
    batches: BATCHES.length,
    students: students.length,
    avgAttendance,
    low: students.filter((s) => s.percent < 60).length,
    behind: students.filter((s) => s.pending > 0).length,
    subjects: SUBJECT_PLANS.length,
    faculty: new Set(SUBJECT_PLANS.map((p) => p.professor.id)).size,
    labs: new Set([...BATCHES.map((b) => b.lab), ...SUBJECT_PLANS.map((p) => p.lab)]).size,
  }
}

export function conductedCount(firstSession: Date, intervalDays: number, total: number) {
  let n = 0
  for (let i = 0; i < total; i++) {
    const d = new Date(firstSession)
    d.setDate(d.getDate() + i * intervalDays)
    if (isOnOrBefore(d, TODAY)) n++
  }
  return n
}
