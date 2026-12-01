import writeXlsxFile, { type Row } from 'write-excel-file/browser'
import { PLAN_EXPERIMENTS, PROFESSOR, type Batch, type BatchStudent, type LabSession } from '../data/professor'
import type { Staff } from '../data/experiments'

const bold = (value: string) => ({ value, fontWeight: 'bold' as const })
const header = (value: string) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#E6EDE9', borderStyle: 'thin' as const })

function isoDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function longDate(date: Date) {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/** Attendance sheet for one session. */
export async function exportSessionAttendance(params: {
  session: LabSession
  students: BatchStudent[]
  attendance: Record<string, boolean>
  by: Staff
}) {
  const { session, students, attendance, by } = params
  const present = students.filter((s) => attendance[s.roll]).length
  const rows: Row[] = [
    [bold('LabLedger · Session attendance')],
    [`${session.batch.id} · ${PROFESSOR.subjectCode} (${PROFESSOR.subjectName})`],
    [`${longDate(session.date)} · ${session.batch.start}–${session.batch.end} · ${session.batch.lab}`],
    [session.experimentNo ? `Experiment ${session.experimentNo}: ${session.label}` : session.label],
    [`Recorded by ${by.name} (${by.id}) · Professor ${PROFESSOR.shortName}`],
    [],
    [header('Roll No.'), header('Name'), header('Status')],
    ...students.map((s) => {
      const value = attendance[s.roll]
      return [
        s.roll,
        s.name,
        value === undefined ? 'Not recorded' : { value: value ? 'Present' : 'Absent', color: value ? '#2F6B47' : '#A9463A' },
      ] as Row
    }),
    [],
    [bold('Present'), present],
    [bold('Absent'), students.length - present],
    [bold('Total'), students.length],
  ]
  await writeXlsxFile(rows, { columns: [{ width: 14 }, { width: 26 }, { width: 14 }], sheet: 'Attendance' }).toFile(
    `${session.batch.id}_${PROFESSOR.subjectCode}_Attendance_${isoDate(session.date)}.xlsx`,
  )
}

/** Marks register for a batch: every conducted experiment, with entry progress. */
export async function exportMarksRegister(params: { batch: Batch; students: BatchStudent[]; conducted: number }) {
  const { batch, students, conducted } = params
  const expNos = Array.from({ length: conducted }, (_, i) => i + 1)
  const entered = expNos.map((no) => students.filter((s) => s.experiments.find((e) => e.no === no)?.marks != null).length)

  const rows: Row[] = [
    [bold('LabLedger · Marks register')],
    [`${batch.id} · ${PROFESSOR.subjectCode} (${PROFESSOR.subjectName}) · Professor ${PROFESSOR.shortName}`],
    [`Exported ${longDate(new Date())} · ${conducted} of ${PLAN_EXPERIMENTS.length} experiments conducted · marks out of 100`],
    [],
    [header('Roll No.'), header('Name'), ...expNos.map((n) => header(`Exp ${n}`)), header('Entered'), header('Pending'), header('Average'), header('Attendance %')],
    ...students.map((s) => {
      const marks = expNos.map((no) => s.experiments.find((e) => e.no === no)?.marks ?? null)
      const done = marks.filter((m) => m !== null) as number[]
      return [
        s.roll,
        s.name,
        ...marks.map((m) => (m === null ? { value: '—', color: '#B5742A' } : m)),
        done.length,
        conducted - done.length,
        done.length ? Math.round((done.reduce((a, b) => a + b, 0) / done.length) * 10) / 10 : null,
        Math.round(s.percent),
      ] as Row
    }),
    [],
    [bold('Entries done'), null, ...entered.map((n) => `${n}/${students.length}`)],
  ]
  await writeXlsxFile(rows, {
    columns: [{ width: 14 }, { width: 26 }, ...expNos.map(() => ({ width: 8 })), { width: 9 }, { width: 9 }, { width: 9 }, { width: 13 }],
    sheet: 'Marks register',
  }).toFile(`${batch.id}_${PROFESSOR.subjectCode}_Marks_Register_${isoDate(new Date())}.xlsx`)
}
