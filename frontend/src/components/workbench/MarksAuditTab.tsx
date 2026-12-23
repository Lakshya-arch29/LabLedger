import { useEffect, useState } from 'react'
import {
  api,
  ApiError,
  type BatchItem,
  type ExperimentItem,
  type LabAssistantItem,
  type MarkItem,
  type MarksAuditItem,
  type SubjectItem,
} from '../../lib/api'
import { Field, Panel, btnPrimaryCls, btnSecondaryCls, inputCls } from './ui'
import type { VerifiedSession } from '../../types/auth'

interface Props {
  session: VerifiedSession
  onSuccess: (msg: string) => void
  onError: (err: unknown) => void
}

export default function MarksAuditTab({ session, onSuccess, onError }: Props) {
  const isAssistant = session.role.id === 'lab_assistant'
  const isHod = session.role.id === 'hod'
  const canViewAudit = session.role.id === 'hod' || session.role.id === 'professor'

  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [batches, setBatches] = useState<BatchItem[]>([])
  const [assistants, setAssistants] = useState<LabAssistantItem[]>([])
  const [experiments, setExperiments] = useState<ExperimentItem[]>([])

  const [subjectName, setSubjectName] = useState('')
  const [experimentId, setExperimentId] = useState<number | ''>('')
  const [batchName, setBatchName] = useState('')
  const [staffId, setStaffId] = useState(() => (isAssistant ? session.user?.staffId ?? '' : ''))

  const [rows, setRows] = useState<MarkItem[]>([])
  const [draftMarks, setDraftMarks] = useState<Record<string, string>>({})
  const [history, setHistory] = useState<MarksAuditItem[] | null>(null)
  const [historyTitle, setHistoryTitle] = useState('')

  useEffect(() => {
    Promise.allSettled([
      api.getSubjects(),
      api.getBatches(),
      isHod ? api.getLabAssistants() : Promise.resolve([] as LabAssistantItem[]),
    ]).then((res) => {
      if (res[0].status === 'fulfilled') {
        setSubjects(res[0].value)
        if (res[0].value.length > 0) setSubjectName(res[0].value[0].name)
      }
      if (res[1].status === 'fulfilled') {
        setBatches(res[1].value)
        if (res[1].value.length > 0) setBatchName(res[1].value[0].name)
      }
      if (isHod && res[2].status === 'fulfilled') {
        setAssistants(res[2].value)
        if (!staffId && res[2].value.length > 0) setStaffId(res[2].value[0].staffId)
      }
    })
  }, [isHod])

  useEffect(() => {
    if (!subjectName) {
      setExperiments([])
      setExperimentId('')
      return
    }
    api
      .getExperiments(subjectName)
      .then((list) => {
        setExperiments(list)
        setExperimentId(list.length > 0 ? list[0].id : '')
      })
      .catch(() => {
        setExperiments([])
        setExperimentId('')
      })
  }, [subjectName])

  async function loadMarksSheet() {
    if (!experimentId || !batchName) return
    try {
      const data = await api.getExperimentMarksByBatch(Number(experimentId), batchName)
      setRows(data)
      const drafts: Record<string, string> = {}
      data.forEach((r) => {
        drafts[r.rollNo] = r.marksObtained != null ? String(r.marksObtained) : ''
      })
      setDraftMarks(drafts)
      setHistory(null)
    } catch (err) {
      onError(err)
    }
  }

  useEffect(() => {
    if (experimentId && batchName) {
      loadMarksSheet()
    } else {
      setRows([])
    }
  }, [experimentId, batchName])

  async function handleBulkSubmit() {
    if (!experimentId || !staffId) return
    const unenteredEntries = rows
      .filter((r) => !r.entered && draftMarks[r.rollNo] !== '' && draftMarks[r.rollNo] != null)
      .map((r) => ({
        rollNo: r.rollNo,
        marksObtained: Number(draftMarks[r.rollNo]),
      }))

    if (unenteredEntries.length === 0) {
      onError(new Error('Enter marks for at least one ungraded student before bulk submit.'))
      return
    }

    try {
      const created = await api.bulkEnterMarks(Number(experimentId), {
        staffId,
        batchName,
        entries: unenteredEntries,
      })
      onSuccess(`Bulk saved ${created.length} marks`)
      await loadMarksSheet()
    } catch (err) {
      onError(err)
    }
  }

  async function handleSaveSingle(rollNo: string) {
    if (!experimentId || !staffId) return
    const raw = draftMarks[rollNo]
    if (raw === '' || raw == null) {
      onError(new Error(`Enter a numeric mark for roll ${rollNo}`))
      return
    }
    const existingRow = rows.find((r) => r.rollNo === rollNo)
    try {
      const updated = await api.putSingleMark(Number(experimentId), rollNo, {
        marksObtained: Number(raw),
        staffId,
        ...(existingRow?.entered && existingRow.version != null ? { version: existingRow.version } : {}),
      })
      onSuccess(`${updated.message ?? 'Saved'} for Roll ${rollNo}: ${updated.marksObtained}/${updated.maxMarks}`)
      await loadMarksSheet()
    } catch (err) {
      onError(err)
      if (err instanceof ApiError && err.status === 409) {
        await loadMarksSheet()
      }
    }
  }

  async function handleViewHistory(mark: MarkItem) {
    if (!mark.id) return
    try {
      const items = await api.getMarkHistory(mark.id)
      setHistory(items)
      setHistoryTitle(`${mark.studentName} (Roll ${mark.rollNo}) · Exp ${mark.expNo}: ${mark.experimentTitle}`)
    } catch (err) {
      onError(err)
    }
  }

  const selectedExp = experiments.find((e) => e.id === experimentId)

  return (
    <div className="space-y-6">
      <Panel
        title="Marks Sheet & Bulk / Single Entry"
        subtitle="GET /api/experiments/{id}/marks, POST (initial bulk), PUT (single enter/update)"
        action={
          <button type="button" onClick={loadMarksSheet} className={btnSecondaryCls}>
            Refresh Sheet
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <Field label="Subject">
            <select className={inputCls} value={subjectName} onChange={(e) => setSubjectName(e.target.value)}>
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Experiment">
            <select
              className={inputCls}
              value={experimentId}
              onChange={(e) => setExperimentId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Select experiment</option>
              {experiments.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  Exp {exp.expNo} — {exp.title} (max {exp.maxMarks})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Batch">
            <select className={inputCls} value={batchName} onChange={(e) => setBatchName(e.target.value)}>
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Lab Assistant (staffId)">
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
              <input className={inputCls} value="Read-only (Lab Assistant enters marks)" readOnly />
            )}
          </Field>
        </div>

        <div className="border border-rule overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
              <tr>
                <th className="px-3 py-2">Roll No</th>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Marks {selectedExp ? `(0–${selectedExp.maxMarks})` : ''}</th>
                <th className="px-3 py-2">Entered By</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.rollNo} className="border-b border-rule last:border-b-0">
                  <td className="px-3 py-2 font-mono text-[12px]">{r.rollNo}</td>
                  <td className="px-3 py-2">{r.studentName}</td>
                  <td className="px-3 py-2 font-mono text-[11.5px]">
                    {r.entered ? (
                      <span className="text-good">ENTERED</span>
                    ) : (
                      <span className="text-warn">NOT ENTERED</span>
                    )}
                  </td>
                  <td className="px-3 py-2 w-32">
                    <input
                      type="number"
                      min={0}
                      max={r.maxMarks}
                      className={inputCls}
                      disabled={!isAssistant}
                      value={draftMarks[r.rollNo] ?? ''}
                      onChange={(e) => setDraftMarks((prev) => ({ ...prev, [r.rollNo]: e.target.value }))}
                      placeholder="—"
                    />
                  </td>
                  <td className="px-3 py-2 font-mono text-[12px] text-ink-muted">{r.enteredByStaffId ?? '—'}</td>
                  <td className="px-3 py-2 text-right space-x-3">
                    {isAssistant && (
                      <button
                        type="button"
                        onClick={() => handleSaveSingle(r.rollNo)}
                        className="text-[12px] underline text-pine cursor-pointer"
                      >
                        {r.entered ? 'Update (PUT)' : 'Save (PUT)'}
                      </button>
                    )}
                    {canViewAudit && r.id && (
                      <button
                        type="button"
                        onClick={() => handleViewHistory(r)}
                        className="text-[12px] underline text-ink-muted cursor-pointer"
                      >
                        Audit History
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-ink-faint">
                    Select a subject, experiment, and batch to load students.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {isAssistant && rows.some((r) => !r.entered) && (
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={handleBulkSubmit} className={btnPrimaryCls}>
              Bulk Submit Initial Marks (POST)
            </button>
          </div>
        )}
      </Panel>

      {history && (
        <Panel
          title="Marks Audit Trail"
          subtitle={`GET /api/marks/{id}/history — ${historyTitle}`}
          action={
            <button type="button" onClick={() => setHistory(null)} className={btnSecondaryCls}>
              Close
            </button>
          }
        >
          <div className="border border-rule overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">Audit ID</th>
                  <th className="px-3 py-2">Old Value</th>
                  <th className="px-3 py-2">New Value</th>
                  <th className="px-3 py-2">Changed By</th>
                  <th className="px-3 py-2">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[12px]">#{h.id}</td>
                    <td className="px-3 py-2 font-mono text-[12px]">{h.oldValue ?? 'NULL (initial)'}</td>
                    <td className="px-3 py-2 font-mono text-[12px] font-medium">{h.newValue}</td>
                    <td className="px-3 py-2">
                      {h.changedByName} <span className="font-mono text-[12px]">({h.changedByStaffId})</span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[12px] text-ink-muted">
                      {new Date(h.changedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  )
}
