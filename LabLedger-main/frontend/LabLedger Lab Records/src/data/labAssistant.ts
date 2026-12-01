import { BATCHES, PROFESSOR, getBatchStudents } from './professor'
import { reportMismatch } from './ledgerStore'
import { daysAgo } from '../lib/dates'
import type { Staff } from './experiments'

export const LAB_ASSISTANT = {
  fullName: 'Sanjay Patwardhan',
  shortName: 'S. Patwardhan',
  initials: 'SP',
  staffId: 'LAB-108',
  designation: 'Lab Assistant',
  department: 'Computer Engineering',
  labs: ['Systems Lab 3', 'Systems Lab 1'],
  shift: 'Mon–Sat · 9:00 AM – 5:00 PM',
  phone: '+91 98335 61840',
  email: 's.patwardhan@college.edu.in',
}

export const ASSISTANT_STAFF: Staff = { name: LAB_ASSISTANT.shortName, id: LAB_ASSISTANT.staffId }

/** Batches whose practicals this assistant runs. */
export const ASSISTANT_BATCHES = BATCHES.filter((b) => b.assistant.id === LAB_ASSISTANT.staffId)

export const ASSISTANT_PROFESSOR = PROFESSOR

let seeded = false

/** A few mismatch reports already raised by students, for the review queue. */
export function ensureSeedReports() {
  if (seeded) return
  seeded = true
  const picks: { batchIndex: number; studentIndex: number; delta: number; note: string; ago: number }[] = [
    { batchIndex: 0, studentIndex: 4, delta: 12, note: 'Journal was certified with 12 more marks than shown here.', ago: 3 },
    { batchIndex: 2, studentIndex: 1, delta: -8, note: 'Marks look higher than certified; please recheck the journal.', ago: 2 },
    { batchIndex: 1, studentIndex: 9, delta: 15, note: 'Professor certified the write-up after viva; marks were updated in the journal.', ago: 1 },
  ]
  for (const pick of picks) {
    const batch = ASSISTANT_BATCHES[pick.batchIndex]
    if (!batch) continue
    const student = getBatchStudents(batch)[pick.studentIndex]
    const exp = [...student.experiments].reverse().find((e) => e.status === 'marked' && e.marks !== null && e.no <= 8)
    if (!exp || exp.marks === null) continue
    reportMismatch(
      {
        roll: student.roll,
        name: student.name,
        batchId: batch.id,
        subject: PROFESSOR.subjectCode,
        expNo: exp.no,
        expName: exp.name,
        recordedMarks: exp.marks,
        claimedMarks: Math.max(0, Math.min(100, exp.marks + pick.delta)),
        note: pick.note,
      },
      daysAgo(pick.ago, 11 + pick.ago, 20),
    )
  }
}
