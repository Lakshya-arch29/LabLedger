import { useEffect, useState, type FormEvent } from 'react'
import {
  api,
  ApiError,
  type BatchItem,
  type ExperimentItem,
  type LabItem,
  type LabSessionItem,
  type ProfessorItem,
  type SubjectItem,
} from '../../lib/api'
import { Field, Panel, btnPrimaryCls, btnSecondaryCls, inputCls } from './ui'
import type { VerifiedSession } from '../../types/auth'

interface Props {
  session: VerifiedSession
  onSuccess: (msg: string) => void
  onError: (err: unknown) => void
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export default function SessionsExperimentsTab({ session, onSuccess, onError }: Props) {
  const isHod = session.role.id === 'hod'
  const canManageSessions = session.role.id === 'hod'
  const canManageExperiments = session.role.id === 'hod' || session.role.id === 'professor'

  const [professors, setProfessors] = useState<ProfessorItem[]>([])
  const [labs, setLabs] = useState<LabItem[]>([])
  const [batches, setBatches] = useState<BatchItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [sessions, setSessions] = useState<LabSessionItem[]>([])

  // Session form (create or edit)
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null)
  const [editingSessionVersion, setEditingSessionVersion] = useState<number | undefined>(undefined)
  const [facultyId, setFacultyId] = useState(() => session.user?.facultyId ?? '')
  const [labName, setLabName] = useState('')
  const [batchName, setBatchName] = useState('')
  const [subjectName, setSubjectName] = useState('')
  const [sessionExperimentId, setSessionExperimentId] = useState('')
  const [sessionExperiments, setSessionExperiments] = useState<ExperimentItem[]>([])
  const [sessionDate, setSessionDate] = useState(todayIso)
  const [startTime, setStartTime] = useState('10:00:00')
  const [endTime, setEndTime] = useState('12:00:00')

  // Session filters
  const [filterBatchId, setFilterBatchId] = useState('')
  const [filterDate, setFilterDate] = useState('')

  // Experiments
  const [expSubject, setExpSubject] = useState('')
  const [experiments, setExperiments] = useState<ExperimentItem[]>([])
  const [editingExpId, setEditingExpId] = useState<number | null>(null)
  const [editingExpVersion, setEditingExpVersion] = useState<number | undefined>(undefined)
  const [expNo, setExpNo] = useState('1')
  const [expTitle, setExpTitle] = useState('')
  const [expMaxMarks, setExpMaxMarks] = useState('20')

  async function loadDropdowns() {
    const res = await Promise.allSettled([
      isHod ? api.getProfessors() : Promise.resolve([] as ProfessorItem[]),
      api.getLabs(),
      api.getBatches(),
      api.getSubjects(),
      api.getSessions(),
    ])
    if (isHod && res[0].status === 'fulfilled') setProfessors(res[0].value)
    if (res[1].status === 'fulfilled') setLabs(res[1].value)
    if (res[2].status === 'fulfilled') setBatches(res[2].value)
    if (res[3].status === 'fulfilled') {
      setSubjects(res[3].value)
      if (!expSubject && res[3].value.length > 0) {
        setExpSubject(res[3].value[0].name)
      }
    }
    if (res[4].status === 'fulfilled') setSessions(res[4].value)
  }

  useEffect(() => {
    loadDropdowns()
  }, [])

  useEffect(() => {
    if (!expSubject.trim()) {
      setExperiments([])
      return
    }
    api.getExperiments(expSubject.trim()).then(setExperiments).catch(() => setExperiments([]))
  }, [expSubject])

  useEffect(() => {
    if (!subjectName.trim()) {
      setSessionExperiments([])
      return
    }
    api
      .getExperiments(subjectName.trim())
      .then((list) => {
        setSessionExperiments(list)
        setSessionExperimentId((prev) =>
          prev && list.some((exp) => String(exp.id) === prev) ? prev : '',
        )
      })
      .catch(() => {
        setSessionExperiments([])
        setSessionExperimentId('')
      })
  }, [subjectName])

  async function fetchFilteredSessions() {
    try {
      const list = await api.getSessions({
        batchId: filterBatchId || undefined,
        date: filterDate || undefined,
      })
      setSessions(list)
    } catch (err) {
      onError(err)
    }
  }

  function resetSessionForm() {
    setEditingSessionId(null)
    setEditingSessionVersion(undefined)
    setSessionExperimentId('')
    setStartTime('10:00:00')
    setEndTime('12:00:00')
  }

  async function handleSaveSession(e: FormEvent) {
    e.preventDefault()
    const payload = {
      faculty_id: facultyId,
      ...(labName ? { lab_name: labName } : {}),
      batch_name: batchName,
      subject_name: subjectName,
      experimentId: sessionExperimentId ? Number(sessionExperimentId) : null,
      sessionDate,
      startTime: startTime.length === 5 ? `${startTime}:00` : startTime,
      endTime: endTime.length === 5 ? `${endTime}:00` : endTime,
    }
    try {
      if (editingSessionId) {
        await api.updateSession(editingSessionId, { ...payload, version: editingSessionVersion })
        onSuccess(`Updated lab session #${editingSessionId}`)
      } else {
        const created = await api.createSession(payload)
        onSuccess(`Created lab session #${created.id} in ${created.labName}`)
      }
      resetSessionForm()
      await fetchFilteredSessions()
    } catch (err) {
      onError(err)
      if (err instanceof ApiError && err.status === 409) {
        resetSessionForm()
        await fetchFilteredSessions()
      }
    }
  }

  function startEditSession(s: LabSessionItem) {
    setEditingSessionId(s.id)
    setEditingSessionVersion(s.version)
    setFacultyId(s.facultyId)
    setLabName(s.labName)
    setBatchName(s.batchName)
    setSubjectName(s.subjectCode)
    setSessionExperimentId(s.experimentId != null ? String(s.experimentId) : '')
    setSessionDate(s.sessionDate)
    setStartTime(s.startTime)
    setEndTime(s.endTime)
  }

  async function handleDeleteSession(id: number) {
    try {
      await api.deleteSession(id)
      onSuccess(`Deleted session #${id}`)
      if (editingSessionId === id) resetSessionForm()
      await fetchFilteredSessions()
    } catch (err) {
      onError(err)
    }
  }

  async function handleSaveExperiment(e: FormEvent) {
    e.preventDefault()
    if (!expSubject.trim()) return
    const payload = {
      exp_no: Number(expNo),
      title: expTitle.trim(),
      max_marks: Number(expMaxMarks),
    }
    try {
      if (editingExpId) {
        await api.updateExperiment(editingExpId, { ...payload, version: editingExpVersion })
        onSuccess(`Updated experiment #${editingExpId}`)
        setEditingExpId(null)
        setEditingExpVersion(undefined)
      } else {
        const created = await api.addExperiment(expSubject.trim(), payload)
        onSuccess(`Added Exp ${created.expNo}: ${created.title}`)
      }
      setExpTitle('')
      setExperiments(await api.getExperiments(expSubject.trim()))
    } catch (err) {
      onError(err)
      if (err instanceof ApiError && err.status === 409) {
        setEditingExpId(null)
        setEditingExpVersion(undefined)
        setExperiments(await api.getExperiments(expSubject.trim()).catch(() => []))
      }
    }
  }

  return (
    <div className="space-y-6">
      {canManageSessions && (
      <Panel
        title={editingSessionId ? `Edit Lab Session #${editingSessionId}` : 'Schedule Lab Session'}
        subtitle="POST /api/sessions & PUT /api/sessions/{id} — Checks lab, batch, and professor time overlaps."
        action={
          editingSessionId ? (
            <button type="button" onClick={resetSessionForm} className={btnSecondaryCls}>
              Cancel Edit
            </button>
          ) : (
            <button type="button" onClick={loadDropdowns} className={btnSecondaryCls}>
              Refresh
            </button>
          )
        }
      >
        <form onSubmit={handleSaveSession} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <Field label="Professor (faculty_id)">
            {professors.length > 0 ? (
              <select className={inputCls} value={facultyId} onChange={(e) => setFacultyId(e.target.value)} required>
                <option value="">Select professor</option>
                {professors.map((p) => (
                  <option key={p.facultyId} value={p.facultyId}>
                    {p.name} ({p.facultyId})
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={inputCls}
                value={facultyId}
                onChange={(e) => setFacultyId(e.target.value)}
                placeholder="e.g. FAC-2041"
                required
              />
            )}
          </Field>
          <Field label="Lab">
            <select className={inputCls} value={labName} onChange={(e) => setLabName(e.target.value)} required>
              <option value="">Select lab</option>
              {labs.map((l) => (
                <option key={l.name} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Batch">
            <select className={inputCls} value={batchName} onChange={(e) => setBatchName(e.target.value)} required>
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subject">
            <select
              className={inputCls}
              value={subjectName}
              onChange={(e) => {
                setSubjectName(e.target.value)
                setSessionExperimentId('')
              }}
              required
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Experiment (optional)">
            <select
              className={inputCls}
              value={sessionExperimentId}
              onChange={(e) => setSessionExperimentId(e.target.value)}
              disabled={!subjectName}
            >
              <option value="">None selected</option>
              {sessionExperiments.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  Exp {exp.expNo}: {exp.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              type="date"
              className={inputCls}
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
            />
          </Field>
          <Field label="Start Time">
            <input
              type="time"
              step="1"
              className={inputCls}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </Field>
          <Field label="End Time">
            <input
              type="time"
              step="1"
              className={inputCls}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </Field>
          <button type="submit" className={btnPrimaryCls}>
            {editingSessionId ? 'Save Changes' : 'Create Session'}
          </button>
        </form>
      </Panel>
      )}

      <Panel
        title={`Lab Sessions (${sessions.length})`}
        subtitle="GET /api/sessions — Update or delete allowed only before attendance is marked."
        action={
          <div className="flex flex-wrap gap-2 items-center">
            <select
              className={`${inputCls} w-auto`}
              value={filterBatchId}
              onChange={(e) => setFilterBatchId(e.target.value)}
            >
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              className={`${inputCls} w-auto`}
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
            <button type="button" onClick={fetchFilteredSessions} className={btnSecondaryCls}>
              Filter
            </button>
          </div>
        }
      >
        <div className="border border-rule overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Lab</th>
                <th className="px-3 py-2">Batch</th>
                <th className="px-3 py-2">Subject</th>
                <th className="px-3 py-2">Experiment</th>
                <th className="px-3 py-2">Professor</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id} className="border-b border-rule last:border-b-0">
                  <td className="px-3 py-2 font-mono text-[12px]">#{s.id}</td>
                  <td className="px-3 py-2 font-mono text-[12px]">{s.sessionDate}</td>
                  <td className="px-3 py-2 font-mono text-[12px]">
                    {s.startTime}–{s.endTime}
                  </td>
                  <td className="px-3 py-2">{s.labName}</td>
                  <td className="px-3 py-2 font-mono text-[12px]">{s.batchName}</td>
                  <td className="px-3 py-2">{s.subjectCode}</td>
                  <td className="px-3 py-2 text-[12px] text-ink-muted">
                    {s.experimentNo != null ? `Exp ${s.experimentNo}: ${s.experimentTitle || ''}` : '—'}
                  </td>
                  <td className="px-3 py-2">{s.professorName}</td>
                  <td className="px-3 py-2 text-right space-x-3">
                    {canManageSessions && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditSession(s)}
                          className="text-[12px] underline text-pine cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(s.id)}
                          className="text-[12px] underline text-bad cursor-pointer"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-4 text-center text-ink-faint">
                    No sessions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Experiments by Subject"
        subtitle="POST/GET /api/subjects/{subjectName}/experiments & PUT /api/experiments/{id} (editable before marks exist)"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <Field label="Subject Name / Code">
              <select className={inputCls} value={expSubject} onChange={(e) => setExpSubject(e.target.value)}>
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </Field>
            {canManageExperiments && (
              <>
                <Field label="Exp No">
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={expNo}
                    onChange={(e) => setExpNo(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Title">
                  <input
                    className={inputCls}
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="e.g. ER Diagram"
                    required
                  />
                </Field>
                <Field label="Max Marks">
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={expMaxMarks}
                    onChange={(e) => setExpMaxMarks(e.target.value)}
                    required
                  />
                </Field>
                <div className="flex gap-2">
                  <button type="button" onClick={handleSaveExperiment} className={`${btnPrimaryCls} flex-1`}>
                    {editingExpId ? 'Update Exp' : 'Add Exp'}
                  </button>
                  {editingExpId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpId(null)
                        setEditingExpVersion(undefined)
                        setExpTitle('')
                      }}
                      className={btnSecondaryCls}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="border border-rule overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Exp No</th>
                  <th className="px-3 py-2">Title</th>
                  <th className="px-3 py-2">Max Marks</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {experiments.map((exp) => (
                  <tr key={exp.id} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[12px]">#{exp.id}</td>
                    <td className="px-3 py-2 font-mono text-[12px]">Exp {exp.expNo}</td>
                    <td className="px-3 py-2">{exp.title}</td>
                    <td className="px-3 py-2 font-mono text-[12px]">{exp.maxMarks}</td>
                    <td className="px-3 py-2 text-right">
                      {canManageExperiments && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExpId(exp.id)
                            setEditingExpVersion(exp.version)
                            setExpNo(String(exp.expNo))
                            setExpTitle(exp.title)
                            setExpMaxMarks(String(exp.maxMarks))
                          }}
                          className="text-[12px] underline text-pine cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {experiments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-4 text-center text-ink-faint">
                      No experiments for selected subject.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Panel>
    </div>
  )
}
