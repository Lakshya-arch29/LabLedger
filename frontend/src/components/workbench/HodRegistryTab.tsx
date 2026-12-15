import { useEffect, useState, type FormEvent } from 'react'
import {
  api,
  type BatchItem,
  type LabAssistantItem,
  type LabItem,
  type ProfessorItem,
  type ProfessorLabItem,
  type RoleEnum,
  type StudentItem,
  type SubjectItem,
  type UserItem,
} from '../../lib/api'
import { Field, Panel, btnPrimaryCls, btnSecondaryCls, inputCls } from './ui'

interface Props {
  onSuccess: (msg: string) => void
  onError: (err: unknown) => void
}

export default function HodRegistryTab({ onSuccess, onError }: Props) {
  const [users, setUsers] = useState<UserItem[]>([])
  const [students, setStudents] = useState<StudentItem[]>([])
  const [professors, setProfessors] = useState<ProfessorItem[]>([])
  const [assistants, setAssistants] = useState<LabAssistantItem[]>([])
  const [batches, setBatches] = useState<BatchItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [labs, setLabs] = useState<LabItem[]>([])

  // Create forms
  const [userLoginId, setUserLoginId] = useState('')
  const [userRole, setUserRole] = useState<RoleEnum>('STUDENT')

  const [studentLoginId, setStudentLoginId] = useState('')
  const [studentName, setStudentName] = useState('')

  const [profLoginId, setProfLoginId] = useState('')
  const [profFacultyId, setProfFacultyId] = useState('')
  const [profName, setProfName] = useState('')

  const [laLoginId, setLaLoginId] = useState('')
  const [laStaffId, setLaStaffId] = useState('')
  const [laName, setLaName] = useState('')

  const [newLabName, setNewLabName] = useState('')
  const [selectedLab, setSelectedLab] = useState('')
  const [labProfessors, setLabProfessors] = useState<ProfessorLabItem[]>([])
  const [assignFacultyId, setAssignFacultyId] = useState('')
  const [newAssistantStaffId, setNewAssistantStaffId] = useState('')

  const [selectedBatchId, setSelectedBatchId] = useState<number | ''>('')
  const [batchRoster, setBatchRoster] = useState<StudentItem[]>([])

  async function refreshAll() {
    const results = await Promise.allSettled([
      api.getUsers(),
      api.getStudents(),
      api.getProfessors(),
      api.getLabAssistants(),
      api.getBatches(),
      api.getSubjects(),
      api.getLabs(),
    ])
    if (results[0].status === 'fulfilled') setUsers(results[0].value)
    if (results[1].status === 'fulfilled') setStudents(results[1].value)
    if (results[2].status === 'fulfilled') setProfessors(results[2].value)
    if (results[3].status === 'fulfilled') setAssistants(results[3].value)
    if (results[4].status === 'fulfilled') setBatches(results[4].value)
    if (results[5].status === 'fulfilled') setSubjects(results[5].value)
    if (results[6].status === 'fulfilled') {
      setLabs(results[6].value)
      if (!selectedLab && results[6].value.length > 0) {
        setSelectedLab(results[6].value[0].name)
      }
    }
  }

  useEffect(() => {
    refreshAll()
  }, [])

  useEffect(() => {
    if (!selectedLab) {
      setLabProfessors([])
      return
    }
    api.getLabProfessors(selectedLab).then(setLabProfessors).catch(() => setLabProfessors([]))
  }, [selectedLab])

  useEffect(() => {
    if (!selectedBatchId) {
      setBatchRoster([])
      return
    }
    api.getBatchStudents(Number(selectedBatchId)).then(setBatchRoster).catch((e) => {
      setBatchRoster([])
      onError(e)
    })
  }, [selectedBatchId])

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    try {
      const created = await api.createUser({ username: userLoginId.trim(), role: userRole })
      onSuccess(`Created user ${created.username} (${created.role})${created.message ? ` — ${created.message}` : ''}`)
      setUserLoginId('')
      await refreshAll()
    } catch (err) {
      onError(err)
    }
  }

  async function handleCreateStudent(e: FormEvent) {
    e.preventDefault()
    try {
      const created = await api.createStudent({ loginId: studentLoginId.trim(), name: studentName.trim() })
      onSuccess(`Created student ${created.name} (Roll ${created.rollNo}, Batch ${created.batchName})`)
      setStudentLoginId('')
      setStudentName('')
      await refreshAll()
    } catch (err) {
      onError(err)
    }
  }

  async function handleCreateProfessor(e: FormEvent) {
    e.preventDefault()
    try {
      const created = await api.createProfessor({
        loginId: profLoginId.trim(),
        facultyId: profFacultyId.trim(),
        name: profName.trim(),
      })
      onSuccess(`Created professor ${created.name} (${created.facultyId})`)
      setProfLoginId('')
      setProfFacultyId('')
      setProfName('')
      await refreshAll()
    } catch (err) {
      onError(err)
    }
  }

  async function handleCreateAssistant(e: FormEvent) {
    e.preventDefault()
    try {
      const created = await api.createLabAssistant({
        loginId: laLoginId.trim(),
        staffId: laStaffId.trim(),
        name: laName.trim(),
      })
      onSuccess(`Created lab assistant ${created.name} (${created.staffId})`)
      setLaLoginId('')
      setLaStaffId('')
      setLaName('')
      await refreshAll()
    } catch (err) {
      onError(err)
    }
  }

  async function handleCreateLab(e: FormEvent) {
    e.preventDefault()
    try {
      const created = await api.createLab({ name: newLabName.trim() })
      onSuccess(`Created lab ${created.name} (Assistant: ${created.staff_id})`)
      setNewLabName('')
      setSelectedLab(created.name)
      await refreshAll()
    } catch (err) {
      onError(err)
    }
  }

  async function handleAssignProfessor() {
    if (!selectedLab || !assignFacultyId) return
    try {
      await api.assignProfessorToLab(selectedLab, assignFacultyId)
      onSuccess(`Assigned ${assignFacultyId} to ${selectedLab}`)
      setAssignFacultyId('')
      setLabProfessors(await api.getLabProfessors(selectedLab))
    } catch (err) {
      onError(err)
    }
  }

  async function handleRemoveProfessor(facultyId: string) {
    if (!selectedLab) return
    try {
      await api.removeProfessorFromLab(selectedLab, facultyId)
      onSuccess(`Removed ${facultyId} from ${selectedLab}`)
      setLabProfessors(await api.getLabProfessors(selectedLab))
    } catch (err) {
      onError(err)
    }
  }

  async function handleChangeAssistant() {
    if (!selectedLab || !newAssistantStaffId) return
    try {
      await api.changeLabAssistant(selectedLab, newAssistantStaffId)
      onSuccess(`Changed assistant of ${selectedLab} to ${newAssistantStaffId}`)
      setNewAssistantStaffId('')
      await refreshAll()
    } catch (err) {
      onError(err)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel
          title="1. Create Account"
          subtitle="POST /api/users — Create login ID first before creating a profile."
        >
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <Field label="Login ID">
              <input
                className={inputCls}
                value={userLoginId}
                onChange={(e) => setUserLoginId(e.target.value)}
                placeholder="e.g. STU-105"
                required
              />
            </Field>
            <Field label="Role">
              <select className={inputCls} value={userRole} onChange={(e) => setUserRole(e.target.value as RoleEnum)}>
                <option value="STUDENT">STUDENT</option>
                <option value="PROFESSOR">PROFESSOR</option>
                <option value="LAB_ASSISTANT">LAB_ASSISTANT</option>
                <option value="HOD">HOD</option>
              </select>
            </Field>
            <button type="submit" className={btnPrimaryCls}>
              Create User
            </button>
          </form>
        </Panel>

        <Panel title="2. Create Student Profile" subtitle="POST /api/students — Auto-assigns roll number and batch.">
          <form onSubmit={handleCreateStudent} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <Field label="Login ID">
              <input
                className={inputCls}
                value={studentLoginId}
                onChange={(e) => setStudentLoginId(e.target.value)}
                placeholder="STU-105"
                required
              />
            </Field>
            <Field label="Full Name">
              <input
                className={inputCls}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Aarav Sharma"
                required
              />
            </Field>
            <button type="submit" className={btnPrimaryCls}>
              Add Student
            </button>
          </form>
        </Panel>

        <Panel title="3. Create Professor Profile" subtitle="POST /api/professor">
          <form onSubmit={handleCreateProfessor} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Field label="Login ID">
              <input
                className={inputCls}
                value={profLoginId}
                onChange={(e) => setProfLoginId(e.target.value)}
                placeholder="FAC-201"
                required
              />
            </Field>
            <Field label="Faculty ID">
              <input
                className={inputCls}
                value={profFacultyId}
                onChange={(e) => setProfFacultyId(e.target.value)}
                placeholder="Suresh-2001"
                required
              />
            </Field>
            <Field label="Name">
              <input
                className={inputCls}
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                placeholder="Prof. Suresh"
                required
              />
            </Field>
            <button type="submit" className={btnPrimaryCls}>
              Add Professor
            </button>
          </form>
        </Panel>

        <Panel title="4. Create Lab Assistant Profile" subtitle="POST /api/lab-assistants">
          <form onSubmit={handleCreateAssistant} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Field label="Login ID">
              <input
                className={inputCls}
                value={laLoginId}
                onChange={(e) => setLaLoginId(e.target.value)}
                placeholder="LA-101"
                required
              />
            </Field>
            <Field label="Staff ID">
              <input
                className={inputCls}
                value={laStaffId}
                onChange={(e) => setLaStaffId(e.target.value)}
                placeholder="LA-101"
                required
              />
            </Field>
            <Field label="Name">
              <input
                className={inputCls}
                value={laName}
                onChange={(e) => setLaName(e.target.value)}
                placeholder="Ramesh"
                required
              />
            </Field>
            <button type="submit" className={btnPrimaryCls}>
              Add Assistant
            </button>
          </form>
        </Panel>
      </div>

      <Panel
        title="5. Labs & Professor Assignments"
        subtitle="Manage labs, assign/remove professors, and reassign assistants."
        action={
          <button type="button" onClick={refreshAll} className={btnSecondaryCls}>
            Refresh All
          </button>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <form onSubmit={handleCreateLab} className="flex gap-3 items-end">
              <div className="flex-1">
                <Field label="New Lab Name (auto-picks unassigned assistant)">
                  <input
                    className={inputCls}
                    value={newLabName}
                    onChange={(e) => setNewLabName(e.target.value)}
                    placeholder="e.g. DSUJ-306"
                    required
                  />
                </Field>
              </div>
              <button type="submit" className={btnPrimaryCls}>
                Create Lab
              </button>
            </form>

            <div className="border border-rule overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                  <tr>
                    <th className="px-3 py-2">Lab</th>
                    <th className="px-3 py-2">Assistant</th>
                    <th className="px-3 py-2">Staff ID</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {labs.map((lab) => (
                    <tr
                      key={lab.name}
                      className={`border-b border-rule last:border-b-0 ${selectedLab === lab.name ? 'bg-pine/5' : ''}`}
                    >
                      <td className="px-3 py-2 font-medium">{lab.name}</td>
                      <td className="px-3 py-2">{lab.assistant_Name ?? lab.Assistant_Name ?? '—'}</td>
                      <td className="px-3 py-2 font-mono text-[12px]">{lab.staff_id}</td>
                      <td className="px-3 py-2 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedLab(lab.name)}
                          className="text-[12px] underline text-pine cursor-pointer"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.deleteLab(lab.name)
                              onSuccess(`Deleted lab ${lab.name}`)
                              if (selectedLab === lab.name) setSelectedLab('')
                              await refreshAll()
                            } catch (err) {
                              onError(err)
                            }
                          }}
                          className="text-[12px] underline text-bad cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {labs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-4 text-center text-ink-faint">
                        No labs found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <Field label="Selected Lab">
              <select className={inputCls} value={selectedLab} onChange={(e) => setSelectedLab(e.target.value)}>
                <option value="">Select a lab</option>
                {labs.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </Field>

            {selectedLab && (
              <>
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <Field label="Change Assigned Assistant">
                      <select
                        className={inputCls}
                        value={newAssistantStaffId}
                        onChange={(e) => setNewAssistantStaffId(e.target.value)}
                      >
                        <option value="">Select assistant</option>
                        {assistants.map((a) => (
                          <option key={a.staffId} value={a.staffId}>
                            {a.name} ({a.staffId})
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <button type="button" onClick={handleChangeAssistant} className={btnSecondaryCls}>
                    Update Assistant
                  </button>
                </div>

                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <Field label="Assign Professor to Lab">
                      <select
                        className={inputCls}
                        value={assignFacultyId}
                        onChange={(e) => setAssignFacultyId(e.target.value)}
                      >
                        <option value="">Select professor</option>
                        {professors.map((p) => (
                          <option key={p.facultyId} value={p.facultyId}>
                            {p.name} ({p.facultyId})
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <button type="button" onClick={handleAssignProfessor} className={btnPrimaryCls}>
                    Assign
                  </button>
                </div>

                <div className="border border-rule p-3 bg-canvas/50">
                  <p className="font-mono text-[10px] uppercase text-ink-faint mb-2">
                    Assigned Professors ({labProfessors.length})
                  </p>
                  <ul className="space-y-1.5 text-[13px]">
                    {labProfessors.map((p) => (
                      <li key={p.facultyId} className="flex items-center justify-between">
                        <span>
                          {p.professorName} <span className="font-mono text-[12px] text-ink-muted">({p.facultyId})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveProfessor(p.facultyId)}
                          className="text-[12px] underline text-bad cursor-pointer"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                    {labProfessors.length === 0 && <li className="text-ink-faint">No professors assigned yet.</li>}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel title={`Students (${students.length})`} subtitle="GET /api/students">
          <div className="max-h-64 overflow-y-auto space-y-1.5 text-[13px]">
            {students.map((s) => (
              <div key={s.rollNo} className="flex justify-between border-b border-rule/60 pb-1">
                <span>
                  <span className="font-mono text-[12px]">#{s.rollNo}</span> {s.name}
                </span>
                <span className="font-mono text-[11.5px] text-ink-muted">{s.batchName}</span>
              </div>
            ))}
            {students.length === 0 && <p className="text-ink-faint">No students yet.</p>}
          </div>
        </Panel>

        <Panel title={`Batches & Roster (${batches.length})`} subtitle="GET /api/batch & /api/batch/{id}/students">
          <Field label="Inspect Batch Roster">
            <select
              className={inputCls}
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} (id: {b.id})
                </option>
              ))}
            </select>
          </Field>
          <div className="mt-3 max-h-48 overflow-y-auto space-y-1 text-[13px]">
            {batchRoster.map((s) => (
              <div key={s.rollNo} className="flex justify-between border-b border-rule/60 pb-1">
                <span>{s.name}</span>
                <span className="font-mono text-[12px] text-ink-muted">Roll {s.rollNo}</span>
              </div>
            ))}
            {selectedBatchId && batchRoster.length === 0 && <p className="text-ink-faint">No students in batch.</p>}
          </div>
        </Panel>

        <Panel title={`Subjects (${subjects.length}) & Users (${users.length})`} subtitle="GET /api/subject & /api/users">
          <div className="space-y-3 text-[13px]">
            <div>
              <p className="font-mono text-[10px] uppercase text-ink-faint mb-1">Subjects</p>
              <div className="max-h-24 overflow-y-auto space-y-1">
                {subjects.map((sub) => (
                  <div key={sub.code} className="flex justify-between">
                    <span>{sub.name}</span>
                    <span className="font-mono text-[12px] text-ink-muted">{sub.code}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-ink-faint mb-1">Active Users</p>
              <div className="max-h-28 overflow-y-auto space-y-1">
                {users.map((u) => (
                  <div key={u.id ?? u.username} className="flex justify-between">
                    <span className="font-mono text-[12px]">{u.username}</span>
                    <span className="text-[11.5px] text-ink-muted">{u.role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}
