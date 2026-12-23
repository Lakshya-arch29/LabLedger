import { useEffect, useState } from 'react'
import {
  api,
  ApiError,
  type AttendanceStatus,
  type BatchAttendanceSummaryResponse,
  type BatchItem,
  type LabAssistantItem,
  type LabSessionItem,
  type SessionAttendanceResponse,
  type SessionRosterResponse,
  type SubjectItem,
} from '../../lib/api'
import { Field, Panel, btnPrimaryCls, btnSecondaryCls, inputCls } from './ui'
import type { VerifiedSession } from '../../types/auth'

interface Props {
  session: VerifiedSession
  onSuccess: (msg: string) => void
  onError: (err: unknown) => void
}

export default function AttendanceTab({ session, onSuccess, onError }: Props) {
  const isAssistant = session.role.id === 'lab_assistant'
  const isHod = session.role.id === 'hod'
  const canViewBatchSummary = session.role.id === 'hod' || session.role.id === 'professor'

  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [assistants, setAssistants] = useState<LabAssistantItem[]>([])
  const [batches, setBatches] = useState<BatchItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])

  const [selectedSessionId, setSelectedSessionId] = useState<number | ''>('')
  const [staffId, setStaffId] = useState(() => (isAssistant ? session.user?.staffId ?? '' : ''))
  const [roster, setRoster] = useState<SessionRosterResponse | null>(null)
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({})
  const [savedAttendance, setSavedAttendance] = useState<SessionAttendanceResponse | null>(null)

  // Batch summary
  const [summaryBatchId, setSummaryBatchId] = useState<number | ''>('')
  const [summarySubject, setSummarySubject] = useState('')
  const [batchSummary, setBatchSummary] = useState<BatchAttendanceSummaryResponse | null>(null)

  async function loadBase() {
    const res = await Promise.allSettled([
      api.getSessions(),
      isHod ? api.getLabAssistants() : Promise.resolve([] as LabAssistantItem[]),
      api.getBatches(),
      api.getSubjects(),
    ])
    if (res[0].status === 'fulfilled') {
      setSessions(res[0].value)
      if (!selectedSessionId && res[0].value.length > 0) {
        setSelectedSessionId(res[0].value[0].id)
      }
    }
    if (isHod && res[1].status === 'fulfilled') {
      setAssistants(res[1].value)
      if (!staffId && res[1].value.length > 0) {
        setStaffId(res[1].value[0].staffId)
      }
    }
    if (res[2].status === 'fulfilled') {
      setBatches(res[2].value)
      if (!summaryBatchId && res[2].value.length > 0) {
        setSummaryBatchId(res[2].value[0].id)
      }
    }
    if (res[3].status === 'fulfilled') setSubjects(res[3].value)
  }

  useEffect(() => {
    loadBase()
  }, [])

  async function loadSessionData(sessionId: number) {
    if (!isAssistant) {
      setRoster(null)
      try {
        const att = await api.getSessionAttendance(sessionId)
        setSavedAttendance(att)
      } catch {
        setSavedAttendance(null)
      }
      return
    }
    try {
      const r = await api.getSessionRoster(sessionId)
      setRoster(r)
      if (r.attendanceMarked) {
        const att = await api.getSessionAttendance(sessionId)
        setSavedAttendance(att)
        const map: Record<string, AttendanceStatus> = {}
        att.records.forEach((rec) => {
          map[rec.rollNo] = rec.status
        })
        setStatuses(map)
      } else {
        setSavedAttendance(null)
        const map: Record<string, AttendanceStatus> = {}
        r.students.forEach((s) => {
          map[s.rollNo] = 'PRESENT'
        })
        setStatuses(map)
      }
    } catch (err) {
      onError(err)
    }
  }

  useEffect(() => {
    if (!selectedSessionId) {
      setRoster(null)
      setSavedAttendance(null)
      return
    }
    loadSessionData(Number(selectedSessionId))
  }, [selectedSessionId])

  async function handleSubmitOrUpdate() {
    if (!roster || !selectedSessionId) return
    const versionByRollNo = new Map<string, number | undefined>()
    savedAttendance?.records.forEach((rec) => versionByRollNo.set(rec.rollNo, rec.version))
    const records = roster.students.map((s) => ({
      rollNo: s.rollNo,
      status: statuses[s.rollNo] ?? 'PRESENT',
      ...(roster.attendanceMarked ? { version: versionByRollNo.get(s.rollNo) } : {}),
    }))
    try {
      const result = roster.attendanceMarked
        ? await api.updateAttendance(Number(selectedSessionId), { staffId, records })
        : await api.submitAttendance(Number(selectedSessionId), { staffId, records })
      setSavedAttendance(result)
      setRoster({ ...roster, attendanceMarked: true })
      onSuccess(
        `${roster.attendanceMarked ? 'Updated' : 'Submitted'} attendance for session #${selectedSessionId} (${result.presentCount}/${result.totalStudents} present)`,
      )
    } catch (err) {
      onError(err)
      if (err instanceof ApiError && err.status === 409) {
        await loadSessionData(Number(selectedSessionId))
      }
    }
  }

  async function loadBatchSummary() {
    if (!summaryBatchId) return
    try {
      const res = await api.getBatchAttendance(Number(summaryBatchId), summarySubject || undefined)
      setBatchSummary(res)
    } catch (err) {
      onError(err)
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Take / Update Session Attendance"
        subtitle="GET /api/sessions/{id}/roster, POST /api/sessions/{id}/attendance, PUT /api/sessions/{id}/attendance"
        action={
          <button type="button" onClick={loadBase} className={btnSecondaryCls}>
            Refresh Sessions
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <Field label="Select Lab Session">
            <select
              className={inputCls}
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Select session</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.id} · {s.sessionDate} ({s.startTime}) · {s.batchName} · {s.subjectCode} · {s.labName}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Marking Lab Assistant (staffId)">
            {isAssistant ? (
              <input className={inputCls} value={staffId} readOnly />
            ) : assistants.length > 0 ? (
              <select className={inputCls} value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                <option value="">Select assistant</option>
                {assistants.map((a) => (
                  <option key={a.staffId} value={a.staffId}>
                    {a.name} ({a.staffId})
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={inputCls}
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                placeholder="View-only for HOD / Professor"
                readOnly
              />
            )}
          </Field>
        </div>

        {!isAssistant && selectedSessionId && (
          <div className="border border-rule overflow-x-auto">
            {savedAttendance ? (
              <table className="w-full text-left text-[13px]">
                <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                  <tr>
                    <th className="px-3 py-2">Roll No</th>
                    <th className="px-3 py-2">Student Name</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Marked By</th>
                  </tr>
                </thead>
                <tbody>
                  {savedAttendance.records.map((rec) => (
                    <tr key={rec.rollNo} className="border-b border-rule last:border-b-0">
                      <td className="px-3 py-2 font-mono text-[12px]">{rec.rollNo}</td>
                      <td className="px-3 py-2">{rec.studentName}</td>
                      <td className="px-3 py-2 font-mono text-[12px]">{rec.status}</td>
                      <td className="px-3 py-2 font-mono text-[12px] text-ink-muted">{rec.markedByStaffId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="px-4 py-4 text-[13px] text-ink-faint">No attendance recorded for this session yet.</p>
            )}
          </div>
        )}

        {roster && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 border border-rule bg-canvas/50 text-[12.5px]">
              <div>
                <span className="font-medium">{roster.labName}</span> · {roster.batchName} · {roster.subjectCode} (
                {roster.sessionDate})
              </div>
              <span
                className={`font-mono text-[11px] uppercase px-2 py-0.5 border ${
                  roster.attendanceMarked
                    ? 'border-good/40 text-good bg-good/10'
                    : 'border-warn/40 text-warn bg-warn/10'
                }`}
              >
                {roster.attendanceMarked ? 'Marked (Update Mode)' : 'Not Marked Yet (Initial Submit)'}
              </span>
            </div>

            <div className="border border-rule overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                  <tr>
                    <th className="px-3 py-2">Roll No</th>
                    <th className="px-3 py-2">Student Name</th>
                    <th className="px-3 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.students.map((s) => {
                    const st = statuses[s.rollNo] ?? 'PRESENT'
                    return (
                      <tr key={s.rollNo} className="border-b border-rule last:border-b-0">
                        <td className="px-3 py-2 font-mono text-[12px]">{s.rollNo}</td>
                        <td className="px-3 py-2">{s.name}</td>
                        <td className="px-3 py-2 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setStatuses((prev) => ({ ...prev, [s.rollNo]: 'PRESENT' }))}
                            className={`px-3 py-1 border text-[12px] cursor-pointer ${
                              st === 'PRESENT' ? 'bg-pine text-pine-fg border-pine' : 'border-rule text-ink-muted'
                            }`}
                          >
                            PRESENT
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatuses((prev) => ({ ...prev, [s.rollNo]: 'ABSENT' }))}
                            className={`px-3 py-1 border text-[12px] cursor-pointer ${
                              st === 'ABSENT' ? 'bg-bad text-white border-bad' : 'border-rule text-ink-muted'
                            }`}
                          >
                            ABSENT
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between gap-4">
              {savedAttendance ? (
                <p className="text-[12.5px] text-ink-muted">
                  Saved: <strong className="text-ink">{savedAttendance.presentCount}</strong> present,{' '}
                  <strong className="text-ink">{savedAttendance.absentCount}</strong> absent
                </p>
              ) : (
                <span />
              )}
              <button type="button" onClick={handleSubmitOrUpdate} className={btnPrimaryCls}>
                {roster.attendanceMarked ? 'Update Attendance (PUT)' : 'Submit Full Attendance (POST)'}
              </button>
            </div>
          </div>
        )}
      </Panel>

      {canViewBatchSummary && (
      <Panel
        title="Batch Attendance Summary"
        subtitle="GET /api/batches/{id}/attendance?subjectName="
        action={
          <button type="button" onClick={loadBatchSummary} className={btnPrimaryCls}>
            Load Summary
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <Field label="Batch">
            <select
              className={inputCls}
              value={summaryBatchId}
              onChange={(e) => setSummaryBatchId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subject Filter (optional)">
            <select className={inputCls} value={summarySubject} onChange={(e) => setSummarySubject(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </Field>
        </div>

        {batchSummary && (
          <div className="border border-rule overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">Roll No</th>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Present / Total</th>
                  <th className="px-3 py-2 text-right">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {batchSummary.students.map((st) => (
                  <tr key={st.rollNo} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[12px]">{st.rollNo}</td>
                    <td className="px-3 py-2">{st.studentName}</td>
                    <td className="px-3 py-2 font-mono text-[12px]">
                      {st.presentCount} / {st.totalSessions}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[12px]">{st.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      )}
    </div>
  )
}
