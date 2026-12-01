import { useSyncExternalStore } from 'react'
import type { Staff } from './experiments'

/*
 * In-memory ledger shared by every role during a visit. Attendance and marks
 * recorded by the lab assistant appear on the professor and student pages,
 * and every change is appended to the audit log.
 */

export interface MarkEntry {
  marks: number
  enteredOn: Date
  by: Staff
}

export type AuditKind =
  | 'attendance-recorded'
  | 'attendance-changed'
  | 'marks-entered'
  | 'marks-changed'
  | 'mismatch-reported'
  | 'mismatch-upheld'

export interface AuditEntry {
  id: string
  at: Date
  by: string
  kind: AuditKind
  batchId: string
  subject: string
  roll?: string
  name?: string
  expNo?: number
  sessionLabel?: string
  oldValue?: string
  newValue?: string
  reason?: string
}

export type ReportStatus = 'open' | 'corrected' | 'upheld'

export interface MismatchReport {
  id: string
  roll: string
  name: string
  batchId: string
  subject: string
  expNo: number
  expName: string
  recordedMarks: number | null
  claimedMarks: number | null
  note: string
  reportedAt: Date
  status: ReportStatus
  resolvedAt?: Date
  resolution?: string
  correctedTo?: number
}

interface LedgerState {
  attendance: Record<string, Record<string, boolean>>
  marks: Record<string, MarkEntry>
  audit: AuditEntry[]
  reports: MismatchReport[]
  version: number
}

const state: LedgerState = { attendance: {}, marks: {}, audit: [], reports: [], version: 0 }
const listeners = new Set<() => void>()
let seq = 0

function emit() {
  state.version++
  listeners.forEach((l) => l())
}

function nextId(prefix: string) {
  seq++
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

export function marksKey(batchId: string, expNo: number, roll: string) {
  return `${batchId}|${expNo}|${roll}`
}

/* ---------- reads ---------- */

export function getAttendance(sessionId: string): Record<string, boolean> | undefined {
  return state.attendance[sessionId]
}

export function getMarkEntry(batchId: string, expNo: number, roll: string): MarkEntry | undefined {
  return state.marks[marksKey(batchId, expNo, roll)]
}

export function getAudit() {
  return state.audit
}

export function getReports() {
  return state.reports
}

/** Re-render when the ledger changes. Returns a version number. */
export function useLedgerVersion() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state.version,
  )
}

/* ---------- writes ---------- */

export function recordAttendance(params: {
  sessionId: string
  sessionLabel: string
  batchId: string
  subject: string
  by: Staff
  marks: Record<string, boolean>
  previous: Record<string, boolean> | null
  names: Record<string, string>
}) {
  const { sessionId, sessionLabel, batchId, subject, by, marks, previous, names } = params
  const present = Object.values(marks).filter(Boolean).length
  const total = Object.keys(marks).length
  if (!previous) {
    state.audit.unshift({
      id: nextId('audit'),
      at: new Date(),
      by: `${by.name} (${by.id})`,
      kind: 'attendance-recorded',
      batchId,
      subject,
      sessionLabel,
      newValue: `${present} present, ${total - present} absent`,
    })
  } else {
    for (const [roll, isPresent] of Object.entries(marks)) {
      if (previous[roll] === isPresent) continue
      state.audit.unshift({
        id: nextId('audit'),
        at: new Date(),
        by: `${by.name} (${by.id})`,
        kind: 'attendance-changed',
        batchId,
        subject,
        roll,
        name: names[roll],
        sessionLabel,
        oldValue: previous[roll] === undefined ? 'Not recorded' : previous[roll] ? 'Present' : 'Absent',
        newValue: isPresent ? 'Present' : 'Absent',
      })
    }
  }
  state.attendance[sessionId] = { ...marks }
  emit()
}

export function saveMarks(params: {
  batchId: string
  subject: string
  expNo: number
  by: Staff
  entries: { roll: string; name: string; marks: number; previous: number | null }[]
  reason?: string
}) {
  const { batchId, subject, expNo, by, entries, reason } = params
  const now = new Date()
  for (const e of entries) {
    if (e.previous === e.marks) continue
    state.marks[marksKey(batchId, expNo, e.roll)] = { marks: e.marks, enteredOn: now, by }
    state.audit.unshift({
      id: nextId('audit'),
      at: now,
      by: `${by.name} (${by.id})`,
      kind: e.previous === null ? 'marks-entered' : 'marks-changed',
      batchId,
      subject,
      roll: e.roll,
      name: e.name,
      expNo,
      oldValue: e.previous === null ? undefined : String(e.previous),
      newValue: String(e.marks),
      reason: e.previous === null ? undefined : reason,
    })
  }
  emit()
}

export function reportMismatch(report: Omit<MismatchReport, 'id' | 'reportedAt' | 'status'>, at: Date = new Date()) {
  const existing = state.reports.find(
    (r) => r.roll === report.roll && r.batchId === report.batchId && r.expNo === report.expNo && r.status === 'open',
  )
  if (existing) return existing
  const created: MismatchReport = { ...report, id: nextId('report'), reportedAt: at, status: 'open' }
  state.reports.unshift(created)
  state.audit.unshift({
    id: nextId('audit'),
    at,
    by: `${report.name} (${report.roll})`,
    kind: 'mismatch-reported',
    batchId: report.batchId,
    subject: report.subject,
    roll: report.roll,
    name: report.name,
    expNo: report.expNo,
    oldValue: report.recordedMarks === null ? undefined : String(report.recordedMarks),
    newValue: report.claimedMarks === null ? undefined : String(report.claimedMarks),
    reason: report.note,
  })
  emit()
  return created
}

export function resolveReport(params: { id: string; by: Staff; reason: string; correctedTo?: number }) {
  const report = state.reports.find((r) => r.id === params.id)
  if (!report || report.status !== 'open') return
  const now = new Date()
  if (params.correctedTo !== undefined) {
    const previous = getMarkEntry(report.batchId, report.expNo, report.roll)?.marks ?? report.recordedMarks
    state.marks[marksKey(report.batchId, report.expNo, report.roll)] = { marks: params.correctedTo, enteredOn: now, by: params.by }
    state.audit.unshift({
      id: nextId('audit'),
      at: now,
      by: `${params.by.name} (${params.by.id})`,
      kind: 'marks-changed',
      batchId: report.batchId,
      subject: report.subject,
      roll: report.roll,
      name: report.name,
      expNo: report.expNo,
      oldValue: previous === null ? undefined : String(previous),
      newValue: String(params.correctedTo),
      reason: `Mismatch correction: ${params.reason}`,
    })
    report.status = 'corrected'
    report.correctedTo = params.correctedTo
  } else {
    state.audit.unshift({
      id: nextId('audit'),
      at: now,
      by: `${params.by.name} (${params.by.id})`,
      kind: 'mismatch-upheld',
      batchId: report.batchId,
      subject: report.subject,
      roll: report.roll,
      name: report.name,
      expNo: report.expNo,
      reason: params.reason,
    })
    report.status = 'upheld'
  }
  report.resolvedAt = now
  report.resolution = params.reason
  emit()
}
