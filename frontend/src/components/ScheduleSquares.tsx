import { useEffect, useState } from 'react'
import {
  api,
  ApiError,
  type AttendanceStatus,
  type LabSessionItem,
  type MarkItem,
  type MarksAuditItem,
  type SessionAttendanceResponse,
  type SessionRosterResponse,
} from '../lib/api'
import { formatShortIso, isFutureIsoDate, isTodayIsoDate, localTodayIso, withViewTransition } from '../lib/viewTransition'
import { btnPrimaryCls, btnSecondaryCls, StatusBanner } from './workbench/ui'
import type { VerifiedSession } from '../types/auth'

interface ScheduleSquaresProps {
  session: VerifiedSession
  sessions: LabSessionItem[]
  onRefresh?: () => void
}

interface SessionStatusMeta {
  attLoaded: boolean
  attTaken: boolean
  marksLoaded: boolean
  marksEntered: boolean
}

export default function ScheduleSquares({ session, sessions, onRefresh }: ScheduleSquaresProps) {
  const roleId = session.role.id
  const isStudent = roleId === 'student'
  const isAssistant = roleId === 'lab_assistant'
  const canInspectMarksAudit = roleId === 'hod' || roleId === 'professor'
  const staffId = session.user?.staffId ?? ''

  const [openId, setOpenId] = useState<number | null>(null)
  const [morphId, setMorphId] = useState<number | null>(null)
  const [action, setAction] = useState<'attendance' | 'marks' | null>(null)
  const [statusMap, setStatusMap] = useState<Record<number, SessionStatusMeta>>({})

  // Live attendance sheet state
  const [roster, setRoster] = useState<SessionRosterResponse | null>(null)
  const [savedAtt, setSavedAtt] = useState<SessionAttendanceResponse | null>(null)
  const [draftAtt, setDraftAtt] = useState<Record<string, AttendanceStatus>>({})
  const [attBusy, setAttBusy] = useState(false)

  // Live marks sheet state
  const [markRows, setMarkRows] = useState<MarkItem[]>([])
  const [draftMarks, setDraftMarks] = useState<Record<string, string>>({})
  const [marksBusy, setMarksBusy] = useState(false)
  const [auditHistory, setAuditHistory] = useState<{ title: string; rows: MarksAuditItem[] } | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const openSession = sessions.find((s) => s.id === openId) ?? null
  const todayIso = localTodayIso()

  // Load taken / not-taken status lazily when opening a session (staff only)
  useEffect(() => {
    if (!openSession || isStudent) return
    let cancelled = false
    setError(null)
    setSuccess(null)

    const attPromise = api
      .getSessionAttendance(openSession.id)
      .then((res) => ({ taken: res.records.length > 0, data: res }))
      .catch(() => ({ taken: false, data: null }))

    const marksPromise = openSession.experimentId
      ? api
          .getExperimentMarksByBatch(openSession.experimentId, openSession.batchName)
          .then((rows) => ({ entered: rows.some((r) => r.entered), rows }))
          .catch(() => ({ entered: false, rows: [] as MarkItem[] }))
      : Promise.resolve({ entered: false, rows: [] as MarkItem[] })

    Promise.all([attPromise, marksPromise]).then(([att, mk]) => {
      if (cancelled) return
      setSavedAtt(att.data)
      setMarkRows(mk.rows)
      setStatusMap((prev) => ({
        ...prev,
        [openSession.id]: {
          attLoaded: true,
          attTaken: att.taken,
          marksLoaded: true,
          marksEntered: mk.entered,
        },
      }))
    })

    return () => {
      cancelled = true
    }
  }, [openSession?.id, openSession?.experimentId, isStudent])

  async function openAttendanceAction(s: LabSessionItem) {
    if (isAssistant && isFutureIsoDate(s.sessionDate)) {
      setError(`Cannot edit attendance for future session (${s.sessionDate}).`)
      return
    }
    setError(null)
    setSuccess(null)
    setAttBusy(true)
    try {
      const [rosterData, existingAtt] = await Promise.all([
        isAssistant ? api.getSessionRoster(s.id) : Promise.resolve(null),
        api.getSessionAttendance(s.id).catch(() => null),
      ])
      setRoster(rosterData)
      setSavedAtt(existingAtt)
      const map: Record<string, AttendanceStatus> = {}
      if (existingAtt && existingAtt.records.length > 0) {
        existingAtt.records.forEach((r) => {
          map[r.rollNo] = r.status
        })
      } else if (rosterData) {
        rosterData.students.forEach((st) => {
          map[st.rollNo] = 'PRESENT'
        })
      }
      setDraftAtt(map)
      withViewTransition(() => setAction('attendance'))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setAttBusy(false)
    }
  }

  async function handleSaveAttendance() {
    if (!openSession || !staffId) return
    setError(null)
    setSuccess(null)
    setAttBusy(true)
    const isUpdate = Boolean(savedAtt && savedAtt.records.length > 0)
    try {
      const res = isUpdate
        ? await api.updateAttendance(openSession.id, {
            staffId,
            records: savedAtt!.records.map((r) => ({
              rollNo: r.rollNo,
              status: draftAtt[r.rollNo] ?? r.status,
              version: r.version,
            })),
          })
        : await api.submitAttendance(openSession.id, {
            staffId,
            records: (roster?.students ?? []).map((st) => ({
              rollNo: st.rollNo,
              status: draftAtt[st.rollNo] ?? 'PRESENT',
            })),
          })
      setSavedAtt(res)
      setStatusMap((prev) => ({
        ...prev,
        [openSession.id]: {
          attLoaded: true,
          attTaken: true,
          marksLoaded: prev[openSession.id]?.marksLoaded ?? false,
          marksEntered: prev[openSession.id]?.marksEntered ?? false,
        },
      }))
      setSuccess(isUpdate ? 'Attendance updated.' : 'Attendance saved.')
      onRefresh?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      if (err instanceof ApiError && err.status === 409) {
        await openAttendanceAction(openSession)
      }
    } finally {
      setAttBusy(false)
    }
  }

  async function openMarksAction(s: LabSessionItem) {
    if (isAssistant && isFutureIsoDate(s.sessionDate)) {
      setError(`Cannot edit marks for future session (${s.sessionDate}).`)
      return
    }
    if (!s.experimentId) {
      setError('No experiment is linked to this session yet. Ask the HOD to assign one.')
      return
    }
    setError(null)
    setSuccess(null)
    setAuditHistory(null)
    setMarksBusy(true)
    try {
      const rows = await api.getExperimentMarksByBatch(s.experimentId, s.batchName)
      setMarkRows(rows)
      const drafts: Record<string, string> = {}
      rows.forEach((r) => {
        drafts[r.rollNo] = r.marksObtained != null ? String(r.marksObtained) : ''
      })
      setDraftMarks(drafts)
      withViewTransition(() => setAction('marks'))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setMarksBusy(false)
    }
  }

  async function handleSaveSingleMark(row: MarkItem) {
    if (!openSession || !openSession.experimentId || !staffId) return
    const raw = draftMarks[row.rollNo]
    if (raw === '' || raw == null) {
      setError(`Enter a mark for roll ${row.rollNo}.`)
      return
    }
    const num = Number(raw)
    if (Number.isNaN(num) || num < 0 || num > row.maxMarks) {
      setError(`Marks must be between 0 and ${row.maxMarks}.`)
      return
    }
    setError(null)
    setSuccess(null)
    setMarksBusy(true)
    try {
      await api.putSingleMark(openSession.experimentId, row.rollNo, {
        marksObtained: num,
        staffId,
        version: row.id != null ? row.version : null,
      })
      const refreshed = await api.getExperimentMarksByBatch(openSession.experimentId, openSession.batchName)
      setMarkRows(refreshed)
      setStatusMap((prev) => ({
        ...prev,
        [openSession.id]: {
          attLoaded: prev[openSession.id]?.attLoaded ?? false,
          attTaken: prev[openSession.id]?.attTaken ?? false,
          marksLoaded: true,
          marksEntered: refreshed.some((r) => r.entered),
        },
      }))
      setSuccess(`Saved mark for ${row.studentName} (Roll ${row.rollNo}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      if (err instanceof ApiError && err.status === 409) {
        const refreshed = await api
          .getExperimentMarksByBatch(openSession.experimentId, openSession.batchName)
          .catch(() => null)
        if (refreshed) {
          setMarkRows(refreshed)
          const drafts: Record<string, string> = {}
          refreshed.forEach((r) => {
            drafts[r.rollNo] = r.marksObtained != null ? String(r.marksObtained) : ''
          })
          setDraftMarks(drafts)
        }
      }
    } finally {
      setMarksBusy(false)
    }
  }

  async function viewMarkAudit(row: MarkItem) {
    if (!row.id) return
    try {
      const logs = await api.getMarkHistory(row.id)
      setAuditHistory({ title: `${row.studentName} (Roll ${row.rollNo})`, rows: logs })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  function handleOpenSquare(s: LabSessionItem, el: HTMLButtonElement) {
    el.style.viewTransitionName = 'sess-morph'
    setMorphId(s.id)
    setError(null)
    setSuccess(null)
    setAuditHistory(null)
    withViewTransition(() => {
      setOpenId(s.id)
      setAction(null)
    })
  }

  function handleBackToGrid() {
    setMorphId(openId)
    setError(null)
    setSuccess(null)
    setAuditHistory(null)
    withViewTransition(() => {
      setOpenId(null)
      setAction(null)
    })
  }

  // Expanded Session Focus Card
  if (openSession) {
    const dt = formatShortIso(openSession.sessionDate)
    const todayFlag = isTodayIsoDate(openSession.sessionDate)
    const futureLocked = isFutureIsoDate(openSession.sessionDate)
    const meta = statusMap[openSession.id]

    if (action === 'attendance') {
      const rows =
        savedAtt && savedAtt.records.length > 0
          ? savedAtt.records.map((r) => ({ rollNo: r.rollNo, name: r.studentName }))
          : roster?.students ?? []
      return (
        <div className="max-w-[740px] space-y-5">
          <button
            type="button"
            onClick={() => withViewTransition(() => setAction(null))}
            className="text-[13.5px] text-ink-muted hover:text-ink cursor-pointer"
          >
            ← Back to session
          </button>
          <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />
          <section
            className="rounded-[20px] bg-paper border border-pine/45 p-6 sm:p-7 space-y-5"
            style={{ viewTransitionName: 'sess-morph' }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-rule">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.025em] text-ink">
                  Attendance · {openSession.subjectCode} ({openSession.batchName})
                </h2>
                <p className="mt-1 text-[13px] font-mono text-ink-muted">
                  {dt.day} {dt.date}, {openSession.startTime.slice(0, 5)}–{openSession.endTime.slice(0, 5)} · {openSession.labName}
                </p>
              </div>
              <span
                className={`text-[12.5px] font-semibold px-3 py-1 rounded-full ${
                  meta?.attTaken ? 'bg-good/15 text-good' : 'bg-warn/15 text-warn'
                }`}
              >
                {meta?.attTaken ? 'Taken' : 'Not taken'}
              </span>
            </div>

            {rows.length === 0 ? (
              <p className="text-[13.5px] text-ink-muted py-4">No attendance records available yet.</p>
            ) : (
              <div className="divide-y divide-rule">
                {rows.map((st) => {
                  const val = draftAtt[st.rollNo] ?? 'PRESENT'
                  return (
                    <div key={st.rollNo} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[14.5px] font-semibold text-ink">{st.name}</div>
                        <div className="text-[12.5px] font-mono text-ink-muted">Roll {st.rollNo}</div>
                      </div>
                      {isAssistant ? (
                        <div className="inline-grid grid-cols-2 p-0.5 rounded-full bg-well border border-rule w-[148px]">
                          <button
                            type="button"
                            onClick={() => setDraftAtt((p) => ({ ...p, [st.rollNo]: 'PRESENT' }))}
                            className={`py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors ${
                              val === 'PRESENT' ? 'bg-good text-[#09090B]' : 'text-ink-muted'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraftAtt((p) => ({ ...p, [st.rollNo]: 'ABSENT' }))}
                            className={`py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors ${
                              val === 'ABSENT' ? 'bg-bad text-[#09090B]' : 'text-ink-muted'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`text-[12.5px] font-semibold px-3 py-1 rounded-full ${
                            val === 'PRESENT' ? 'bg-good/15 text-good' : 'bg-bad/15 text-bad'
                          }`}
                        >
                          {val === 'PRESENT' ? 'Present' : 'Absent'}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {isAssistant && rows.length > 0 && (
              <div className="flex justify-end pt-2">
                <button type="button" disabled={attBusy} onClick={handleSaveAttendance} className={btnPrimaryCls}>
                  {attBusy ? 'Saving…' : meta?.attTaken ? 'Update attendance' : 'Save attendance'}
                </button>
              </div>
            )}
          </section>
        </div>
      )
    }

    if (action === 'marks') {
      return (
        <div className="max-w-[780px] space-y-5">
          <button
            type="button"
            onClick={() => {
              setAuditHistory(null)
              withViewTransition(() => setAction(null))
            }}
            className="text-[13.5px] text-ink-muted hover:text-ink cursor-pointer"
          >
            ← Back to session
          </button>
          <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />
          <section
            className="rounded-[20px] bg-paper border border-pine/45 p-6 sm:p-7 space-y-5"
            style={{ viewTransitionName: 'sess-morph' }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-rule">
              <div>
                <h2 className="text-[22px] font-bold tracking-[-0.025em] text-ink">
                  Marks · {openSession.subjectCode} ({openSession.batchName})
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  {openSession.experimentNo != null
                    ? `Exp ${openSession.experimentNo}: ${openSession.experimentTitle ?? ''}`
                    : 'No experiment linked'}
                </p>
              </div>
              <span
                className={`text-[12.5px] font-semibold px-3 py-1 rounded-full ${
                  meta?.marksEntered ? 'bg-good/15 text-good' : 'bg-warn/15 text-warn'
                }`}
              >
                {meta?.marksEntered ? 'Entered' : 'Not entered'}
              </span>
            </div>

            {markRows.length === 0 ? (
              <p className="text-[13.5px] text-ink-muted py-4">No students found for this batch.</p>
            ) : (
              <div className="divide-y divide-rule">
                {markRows.map((row) => (
                  <div key={row.rollNo} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[14.5px] font-semibold text-ink">{row.studentName}</div>
                      <div className="text-[12.5px] font-mono text-ink-muted">
                        Roll {row.rollNo}
                        {row.version != null ? ` · v${row.version}` : ''}
                      </div>
                    </div>
                    {isAssistant ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={row.maxMarks}
                          value={draftMarks[row.rollNo] ?? ''}
                          onChange={(e) => setDraftMarks((p) => ({ ...p, [row.rollNo]: e.target.value }))}
                          className="h-9 w-20 px-2.5 rounded-[10px] bg-canvas border border-rule-strong text-[13.5px] font-mono text-ink text-center focus:outline-none focus:border-pine"
                        />
                        <span className="text-[13px] font-mono text-ink-muted">/ {row.maxMarks}</span>
                        <button
                          type="button"
                          disabled={marksBusy}
                          onClick={() => handleSaveSingleMark(row)}
                          className={`${btnPrimaryCls} !h-9 !px-3.5`}
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="text-[14px] font-bold font-mono text-ink">
                          {row.marksObtained != null ? `${row.marksObtained} / ${row.maxMarks}` : '—'}
                        </span>
                        {canInspectMarksAudit && row.id != null && (
                          <button
                            type="button"
                            onClick={() => viewMarkAudit(row)}
                            className="text-[12.5px] text-pine underline cursor-pointer"
                          >
                            History
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {auditHistory && (
              <div className="rounded-[12px] bg-well border border-rule p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-ink">Audit history · {auditHistory.title}</h3>
                  <button
                    type="button"
                    onClick={() => setAuditHistory(null)}
                    className="text-[12px] text-ink-muted underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {auditHistory.rows.length === 0 ? (
                  <p className="text-[12.5px] text-ink-muted">No edits recorded yet.</p>
                ) : (
                  auditHistory.rows.map((a) => (
                    <div key={a.id} className="flex flex-wrap justify-between gap-2 text-[13px] font-mono">
                      <span>
                        {a.oldValue ?? 'Unset'} → <strong className="text-pine">{a.newValue}</strong> · {a.changedByName}
                      </span>
                      <span className="text-ink-muted">{new Date(a.changedAt).toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )
    }

    return (
      <div className="max-w-[740px] space-y-5">
        <button
          type="button"
          onClick={handleBackToGrid}
          className="text-[13.5px] text-ink-muted hover:text-ink cursor-pointer"
        >
          ← Back to schedule
        </button>
        <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />

        <section
          className="rounded-[20px] bg-paper border border-pine/45 p-6 sm:p-7 space-y-6"
          style={{ viewTransitionName: 'sess-morph' }}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[26px] sm:text-[28px] font-bold tracking-[-0.03em] text-ink">
                {openSession.subjectCode} · {openSession.batchName}
              </h2>
              {todayFlag && (
                <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-full bg-pine text-pine-fg">Today</span>
              )}
              {futureLocked && !isStudent && (
                <span className="text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-well border border-rule-strong text-ink-muted">
                  Opens {dt.date}
                </span>
              )}
            </div>
            <p className="text-[14.5px] text-ink-muted">
              {openSession.experimentNo != null
                ? `Exp ${openSession.experimentNo}: ${openSession.experimentTitle ?? ''}`
                : 'No experiment linked to this session yet'}
            </p>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-rule">
            <div>
              <dt className="text-[12px] text-ink-muted">Date</dt>
              <dd className="mt-0.5 text-[14.5px] font-semibold font-mono text-ink">
                {dt.day}, {dt.date}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-muted">Time</dt>
              <dd className="mt-0.5 text-[14.5px] font-semibold font-mono text-ink">
                {openSession.startTime.slice(0, 5)}–{openSession.endTime.slice(0, 5)}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-muted">Lab room</dt>
              <dd className="mt-0.5 text-[14.5px] font-semibold text-ink">{openSession.labName}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-muted">Professor</dt>
              <dd className="mt-0.5 text-[14.5px] font-semibold text-ink">{openSession.professorName}</dd>
            </div>
          </dl>

          {isStudent ? (
            <p className="text-[14px] text-ink-muted">
              {futureLocked
                ? `Upcoming session scheduled for ${dt.date}.`
                : `Session held on ${dt.date} in ${openSession.labName}. View your records in Attendance and Marks.`}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`rounded-[14px] px-4 py-3.5 flex items-center justify-between ${
                    meta?.attTaken ? 'bg-good/12' : 'bg-warn/12'
                  }`}
                >
                  <span className="text-[14px] font-medium text-ink">Attendance</span>
                  <span className={`text-[13.5px] font-bold ${meta?.attTaken ? 'text-good' : 'text-warn'}`}>
                    {!meta?.attLoaded ? 'Checking…' : meta.attTaken ? 'Taken' : 'Not taken'}
                  </span>
                </div>
                <div
                  className={`rounded-[14px] px-4 py-3.5 flex items-center justify-between ${
                    meta?.marksEntered ? 'bg-good/12' : 'bg-warn/12'
                  }`}
                >
                  <span className="text-[14px] font-medium text-ink">Marks</span>
                  <span className={`text-[13.5px] font-bold ${meta?.marksEntered ? 'text-good' : 'text-warn'}`}>
                    {!meta?.marksLoaded ? 'Checking…' : meta.marksEntered ? 'Entered' : 'Not entered'}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {futureLocked && isAssistant ? (
                  <div className="rounded-[12px] px-4 py-3 bg-well border border-rule-strong text-[13.5px] text-ink-muted">
                    Scheduled for <strong className="text-ink">{openSession.sessionDate}</strong>. System date is{' '}
                    <strong className="text-ink font-mono">{todayIso}</strong>. Attendance and marks cannot be edited for
                    sessions scheduled tomorrow or later.
                  </div>
                ) : (
                  <p className="text-[14px] text-ink-muted">
                    {isAssistant ? 'What would you like to do for this session?' : 'Inspect records for this session:'}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={attBusy || (futureLocked && isAssistant)}
                    onClick={() => openAttendanceAction(openSession)}
                    className={btnPrimaryCls}
                  >
                    {isAssistant ? (meta?.attTaken ? 'Update attendance' : 'Enter attendance') : 'View attendance'}
                  </button>
                  <button
                    type="button"
                    disabled={marksBusy || (futureLocked && isAssistant) || !openSession.experimentId}
                    onClick={() => openMarksAction(openSession)}
                    className={btnSecondaryCls}
                  >
                    {isAssistant ? (meta?.marksEntered ? 'Update marks' : 'Enter marks') : 'View marks'}
                  </button>
                </div>
                {!openSession.experimentId && (
                  <p className="text-[12.5px] text-ink-muted">
                    Link an experiment to this session in HOD schedule to enable marks entry here.
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    )
  }

  // Clickable Square Grid
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] text-ink-muted">
          {isStudent ? 'Your batch lab sessions.' : 'Choose a session square to inspect status and actions.'}
        </p>
        <span className="text-[13px] font-mono text-ink-muted">
          Today: <strong className="text-ink">{todayIso}</strong>
        </span>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-[16px] border border-rule bg-paper px-6 py-10 text-center text-[14px] text-ink-muted">
          No sessions scheduled yet.
        </div>
      ) : (
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(236px, 1fr))' }}>
          {sessions.map((s) => {
            const dt = formatShortIso(s.sessionDate)
            const t = isTodayIsoDate(s.sessionDate)
            const fut = isFutureIsoDate(s.sessionDate)
            const meta = statusMap[s.id]
            return (
              <button
                key={s.id}
                type="button"
                onClick={(e) => handleOpenSquare(s, e.currentTarget)}
                style={morphId === s.id ? { viewTransitionName: 'sess-morph' } : undefined}
                className={`day-square min-h-[168px] rounded-[16px] border p-5 flex flex-col justify-between text-left cursor-pointer ${
                  t
                    ? 'border-pine bg-pine-tint'
                    : fut
                    ? 'border-rule bg-paper opacity-75'
                    : 'border-rule bg-paper hover:bg-well'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div>
                    <div className="text-[20px] font-bold tracking-[-0.025em] text-ink">{s.subjectCode}</div>
                    <div className="mt-0.5 text-[13px] font-mono text-ink-muted">
                      {s.batchName} · {s.labName}
                    </div>
                  </div>
                  {t ? (
                    <span className="text-[11.5px] font-bold px-2.5 py-0.5 rounded-full bg-pine text-pine-fg">Today</span>
                  ) : (
                    <span className="text-[12.5px] font-mono text-ink-muted">{dt.date}</span>
                  )}
                </div>

                <div className="text-[13px] w-full">
                  <div className="font-semibold font-mono text-ink">
                    {s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}
                  </div>
                  <div className="mt-0.5 text-ink-muted truncate">
                    {s.experimentNo != null ? `Exp ${s.experimentNo}: ${s.experimentTitle ?? ''}` : 'No experiment linked'}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-rule w-full flex items-center justify-between text-[12.5px] font-semibold">
                  {isStudent ? (
                    <span className="text-ink-muted truncate">{s.professorName}</span>
                  ) : fut ? (
                    <span className="text-ink-muted">Opens {dt.date}</span>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className={meta?.attLoaded ? (meta.attTaken ? 'text-good' : 'text-warn') : 'text-ink-muted'}>
                        Att: {meta?.attLoaded ? (meta.attTaken ? 'Taken' : 'No') : 'Open'}
                      </span>
                      <span className={meta?.marksLoaded ? (meta.marksEntered ? 'text-good' : 'text-warn') : 'text-ink-muted'}>
                        Marks: {meta?.marksLoaded ? (meta.marksEntered ? 'Done' : 'No') : 'Open'}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
