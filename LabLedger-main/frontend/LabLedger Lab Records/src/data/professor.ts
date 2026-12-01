import { SUBJECT_PLANS, experimentsFor, type Staff } from './experiments'
import { ATTENDANCE, getActiveMonths, totalsFor, STUDENT_PROFILE } from './student'
import { SEMESTER_YEAR, TODAY, addDays, isOnOrBefore, startOfDay } from '../lib/dates'
import { getAttendance, getMarkEntry } from './ledgerStore'

export const PROFESSOR = {
  fullName: 'Prof. Anil Kulkarni',
  shortName: 'Prof. A. Kulkarni',
  initials: 'AK',
  facultyId: 'FAC-2041',
  designation: 'Assistant Professor',
  department: 'Computer Engineering',
  subjectCode: 'DBMS',
  subjectName: 'Database Management Systems',
  cabin: 'Staff Room 312, Block B',
  phone: '+91 98190 22417',
  email: 'anil.kulkarni@college.edu.in',
}

const DBMS = SUBJECT_PLANS.find((p) => p.code === 'DBMS')!
export const PLAN_EXPERIMENTS = DBMS.experiments

const PATWARDHAN: Staff = { name: 'S. Patwardhan', id: 'LAB-108' }
const GAIKWAD: Staff = { name: 'V. Gaikwad', id: 'LAB-115' }

export interface Batch {
  id: string
  division: string
  weekday: number
  start: string
  end: string
  lab: string
  assistant: Staff
  firstSession: Date
  /** Sessions lost to holidays, which push the experiment plan back */
  lag: number
  rollStart: number
}

function firstWeekdayOnOrAfter(date: Date, weekday: number) {
  const d = new Date(date)
  while (d.getDay() !== weekday) d.setDate(d.getDate() + 1)
  return d
}

const TERM_START = new Date(SEMESTER_YEAR, 6, 20)
const TERM_END = new Date(SEMESTER_YEAR, 11, 19)

export const BATCHES: Batch[] = [
  { id: 'COMP-C1', division: 'C', weekday: 1, start: '10:00', end: '12:00', lab: 'Systems Lab 3', assistant: PATWARDHAN, firstSession: firstWeekdayOnOrAfter(TERM_START, 1), lag: 0, rollStart: 1001 },
  { id: 'COMP-C2', division: 'C', weekday: 2, start: '14:00', end: '16:00', lab: 'Systems Lab 3', assistant: GAIKWAD, firstSession: firstWeekdayOnOrAfter(TERM_START, 2), lag: 0, rollStart: 1021 },
  { id: 'COMP-C3', division: 'C', weekday: DBMS.firstSession.getDay(), start: '14:00', end: '16:00', lab: 'Systems Lab 3', assistant: PATWARDHAN, firstSession: DBMS.firstSession, lag: 0, rollStart: 1041 },
  { id: 'COMP-C4', division: 'C', weekday: 3, start: '10:00', end: '12:00', lab: 'Systems Lab 1', assistant: PATWARDHAN, firstSession: firstWeekdayOnOrAfter(TERM_START, 3), lag: 1, rollStart: 1061 },
]

/* ------------------------------------------------------------------ */
/* Weekly sessions                                                     */
/* ------------------------------------------------------------------ */

export type SessionKind = 'orientation' | 'experiment' | 'review'

export interface LabSession {
  id: string
  batch: Batch
  date: Date
  kind: SessionKind
  experimentNo: number | null
  label: string
}

const sessionCache = new Map<string, LabSession[]>()

/** One two-hour DBMS practical per week; a new experiment every other session. */
export function sessionsForBatch(batch: Batch): LabSession[] {
  const cached = sessionCache.get(batch.id)
  if (cached) return cached
  const sessions: LabSession[] = []
  for (let s = 0, date = new Date(batch.firstSession); date <= TERM_END; s++, date = addDays(date, 7)) {
    const k = s - batch.lag
    let kind: SessionKind
    let experimentNo: number | null = null
    let label: string
    if (k < 0) {
      kind = 'orientation'
      label = 'Lab orientation and safety briefing'
    } else if (k % 2 === 0 && k / 2 < PLAN_EXPERIMENTS.length) {
      kind = 'experiment'
      experimentNo = k / 2 + 1
      label = PLAN_EXPERIMENTS[experimentNo - 1]
    } else if (k / 2 >= PLAN_EXPERIMENTS.length) {
      kind = 'review'
      label = 'Term work review and journal certification'
    } else {
      kind = 'review'
      label = 'Write-up, viva and journal certification'
    }
    sessions.push({ id: `${batch.id}-${s}`, batch, date: new Date(date), kind, experimentNo, label })
  }
  sessionCache.set(batch.id, sessions)
  return sessions
}

export function sessionsInWeek(weekStart: Date, batches: Batch[] = BATCHES): LabSession[] {
  const weekEnd = addDays(weekStart, 7)
  return batches.flatMap(sessionsForBatch)
    .filter((s) => s.date >= weekStart && s.date < weekEnd)
    .sort((a, b) => a.date.getTime() - b.date.getTime() || a.batch.start.localeCompare(b.batch.start))
}

export function startOfWeek(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

export const TERM_RANGE = { start: startOfWeek(TERM_START), end: startOfWeek(TERM_END) }

export interface PlanProgress {
  no: number
  name: string
  date: Date
  conducted: boolean
}

/** The batch's experiment plan, with what has been conducted as of today. */
export function planProgress(batch: Batch, today: Date = TODAY): PlanProgress[] {
  const sessions = sessionsForBatch(batch)
  return PLAN_EXPERIMENTS.map((name, i) => {
    const session = sessions.find((s) => s.experimentNo === i + 1)!
    return { no: i + 1, name, date: session.date, conducted: isOnOrBefore(session.date, today) }
  })
}

/* ------------------------------------------------------------------ */
/* Students                                                            */
/* ------------------------------------------------------------------ */

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Isha', 'Kabir', 'Meera', 'Arjun', 'Diya', 'Vihaan', 'Sneha',
  'Aditya', 'Pooja', 'Siddharth', 'Kavya', 'Nikhil', 'Riya', 'Omkar', 'Tanvi', 'Yash', 'Shruti',
  'Pranav', 'Neha', 'Harsh', 'Aditi', 'Varun', 'Sakshi', 'Tejas', 'Mitali', 'Kunal', 'Gauri',
  'Atharva', 'Prachi', 'Soham', 'Janhavi', 'Rahul', 'Bhakti', 'Aniket', 'Rutuja', 'Manav', 'Vaishnavi',
]
const SURNAMES = [
  'Patil', 'Joshi', 'Deshpande', 'Kulkarni', 'Shinde', 'Nair', 'Iyer', 'Mehta', 'Gupta', 'Pawar',
  'Kadam', 'Bhosale', 'Rao', 'Chavan', 'Menon', 'Desai', 'Jadhav', 'Sawant', 'Naik', 'Pillai',
  'More', 'Gokhale', 'Bhatt', 'Salunkhe', 'Thakur', 'Verma', 'Malhotra', 'Kapoor', 'Mane', 'Shetty',
]

function seeded(seedText: string) {
  let seed = 0
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

/** Days the assistant has to enter marks before a student counts as behind */
export const ENTRY_GRACE_DAYS = 7

export type MarkStatus = 'marked' | 'pending' | 'due'

export interface StudentExperiment {
  no: number
  name: string
  conductedOn: Date
  status: MarkStatus
  marks: number | null
  enteredOn: Date | null
  enteredBy: Staff | null
}

export interface BatchStudent {
  roll: string
  name: string
  initials: string
  batchId: string
  /** Attendance per session id, for sessions whose attendance has been recorded */
  presence: Record<string, boolean>
  held: number
  attended: number
  percent: number
  experiments: StudentExperiment[]
  /** Overdue marks entries: conducted more than ENTRY_GRACE_DAYS ago with no marks */
  pending: number
  marked: number
  average: number | null
}

function unenteredStatus(conductedOn: Date, today: Date): MarkStatus {
  return isOnOrBefore(addDays(conductedOn, ENTRY_GRACE_DAYS), today) ? 'pending' : 'due'
}

/** Earlier sessions have recorded attendance; today's is taken by the lab assistant. */
export function sessionsWithBaseAttendance(batch: Batch, today: Date = TODAY) {
  const start = startOfDay(today)
  return sessionsForBatch(batch).filter((s) => s.date < start)
}

function buildPresence(sessionIds: string[], attended: number, seedText: string) {
  const rand = seeded(seedText)
  const order = sessionIds.map((_, i) => i).sort(() => rand() - 0.5)
  const absent = new Set(order.slice(0, sessionIds.length - attended))
  return Object.fromEntries(sessionIds.map((id, i) => [id, !absent.has(i)]))
}

const STUDENTS_PER_BATCH = 20
const studentCache = new Map<string, BatchStudent[]>()

/** Base records for a batch, before anything recorded in this visit. */
export function studentsInBatch(batch: Batch, today: Date = TODAY): BatchStudent[] {
  const cached = studentCache.get(batch.id)
  if (cached) return cached

  const rand = seeded(batch.id)
  const baseSessions = sessionsWithBaseAttendance(batch, today).map((s) => s.id)
  const held = baseSessions.length
  const conducted = planProgress(batch, today).filter((p) => p.conducted)
  const used = new Set<string>()

  const students: BatchStudent[] = Array.from({ length: STUDENTS_PER_BATCH }, (_, i) => {
    const rollNo = batch.rollStart + i
    const roll = `23CE${rollNo}`

    // The signed-in student keeps the same figures they see on their own page.
    if (roll === STUDENT_PROFILE.rollNo) {
      const subject = ATTENDANCE.find((a) => a.code === 'DBMS')!
      const pct = totalsFor(subject, getActiveMonths(today), 'all').percent
      const records = experimentsFor(DBMS, today).filter((r) => r.status !== 'upcoming')
      const experiments: StudentExperiment[] = records.map((r) => ({
        no: r.no,
        name: r.name,
        conductedOn: r.completedOn,
        status: r.status === 'marked' ? 'marked' : unenteredStatus(r.completedOn, today),
        marks: r.marks,
        enteredOn: r.enteredOn,
        enteredBy: r.enteredBy,
      }))
      const presence = buildPresence(baseSessions, Math.round((held * pct) / 100), roll)
      return finalize(STUDENT_PROFILE.fullName, roll, batch.id, presence, experiments)
    }

    let name = ''
    do {
      name = `${FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]} ${SURNAMES[Math.floor(rand() * SURNAMES.length)]}`
    } while (used.has(name))
    used.add(name)

    // Most students attend regularly; a few fall behind.
    const roll01 = rand()
    const rate = roll01 < 0.14 ? 0.42 + rand() * 0.16 : roll01 < 0.3 ? 0.6 + rand() * 0.14 : 0.76 + rand() * 0.22
    const attended = Math.min(held, Math.round(held * rate))
    const pendingChance = rate < 0.6 ? 0.18 : rate < 0.75 ? 0.06 : 0.015

    const experiments: StudentExperiment[] = conducted.map((p, idx) => {
      const enteredOn = addDays(p.date, 2 + ((idx * 3 + i) % 5))
      const pending = rand() < pendingChance || !isOnOrBefore(enteredOn, today)
      const base = rate < 0.6 ? 58 : rate < 0.75 ? 68 : 76
      return {
        no: p.no,
        name: p.name,
        conductedOn: p.date,
        status: pending ? unenteredStatus(p.date, today) : 'marked',
        marks: pending ? null : Math.min(100, Math.round(base + rand() * 22)),
        enteredOn: pending ? null : enteredOn,
        enteredBy: pending ? null : batch.assistant,
      }
    })
    return finalize(name, roll, batch.id, buildPresence(baseSessions, attended, roll), experiments)
  })

  studentCache.set(batch.id, students)
  return students
}

function finalize(name: string, roll: string, batchId: string, presence: Record<string, boolean>, experiments: StudentExperiment[]): BatchStudent {
  const marked = experiments.filter((e) => e.status === 'marked')
  const held = Object.keys(presence).length
  const attended = Object.values(presence).filter(Boolean).length
  return {
    roll,
    name,
    initials: name.split(' ').map((p) => p[0]).join('').slice(0, 2),
    batchId,
    presence,
    held,
    attended,
    percent: held ? (attended / held) * 100 : 0,
    experiments,
    pending: experiments.filter((e) => e.status === 'pending').length,
    marked: marked.length,
    average: marked.length ? marked.reduce((s, e) => s + (e.marks ?? 0), 0) / marked.length : null,
  }
}

/** Students of a batch including attendance and marks recorded during this visit. */
export function getBatchStudents(batch: Batch, today: Date = TODAY): BatchStudent[] {
  const sessions = sessionsForBatch(batch)
  return studentsInBatch(batch, today).map((student) => {
    const presence = { ...student.presence }
    for (const session of sessions) {
      const recorded = getAttendance(session.id)
      if (recorded && student.roll in recorded) presence[session.id] = recorded[student.roll]
    }
    const experiments = student.experiments.map((e) => {
      const entry = getMarkEntry(batch.id, e.no, student.roll)
      return entry ? { ...e, status: 'marked' as MarkStatus, marks: entry.marks, enteredOn: entry.enteredOn, enteredBy: entry.by } : e
    })
    return finalize(student.name, student.roll, student.batchId, presence, experiments)
  })
}

/* ------------------------------------------------------------------ */
/* Notices sent by the professor                                       */
/* ------------------------------------------------------------------ */

export interface SentNotice {
  id: string
  batches: string[]
  title: string
  body: string
  attachments: { name: string; size: string }[]
  poll: { question: string; options: string[]; closesAt: Date } | null
  sentAt: Date
}
