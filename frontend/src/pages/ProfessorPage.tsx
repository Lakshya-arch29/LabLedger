import { useEffect, useState, type FormEvent } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import ScheduleSquares from '../components/ScheduleSquares'
import SubjectTiles from '../components/SubjectTiles'
import { StatusBanner, btnPrimaryCls, inputCls } from '../components/workbench/ui'
import {
  api,
  ApiError,
  type ExperimentItem,
  type LabSessionItem,
  type ProfessorExperimentStatusItem,
  type ProfessorSubjectItem,
} from '../lib/api'
import { localTodayIso, withViewTransition } from '../lib/viewTransition'

type SectionId = 'about' | 'schedule' | 'experiments' | 'syllabus'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'about', label: 'About', title: 'About' },
  { id: 'schedule', label: 'Schedule', title: 'Schedule' },
  { id: 'experiments', label: 'Experiments', title: 'Experiments' },
  { id: 'syllabus', label: 'Syllabus', title: 'Manage syllabus' },
]

interface ProfessorPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function ProfessorPage({
  session,
  theme,
  onToggleTheme,
  onOpenWorkbench,
  onSignOut,
}: ProfessorPageProps) {
  const [active, setActive] = useState<SectionId>('about')
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [mySubjects, setMySubjects] = useState<ProfessorSubjectItem[]>([])
  const [chosenExpSubj, setChosenExpSubj] = useState('')
  const [expStatuses, setExpStatuses] = useState<ProfessorExperimentStatusItem[]>([])
  const [loadingExpStatus, setLoadingExpStatus] = useState(false)

  // Syllabus management (scoped strictly to professor's assigned subjects)
  const [sylSubj, setSylSubj] = useState('')
  const [sylExps, setSylExps] = useState<ExperimentItem[]>([])
  const [expNo, setExpNo] = useState('1')
  const [expTitle, setExpTitle] = useState('')
  const [expMaxMarks, setExpMaxMarks] = useState('20')
  const [editingExpId, setEditingExpId] = useState<number | null>(null)
  const [editingExpVer, setEditingExpVer] = useState<number | undefined>(undefined)

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.replace('Prof. ', '').replace('Dr. ', '').slice(0, 2).toUpperCase()
  const facultyId = session.user?.facultyId || session.identifier
  const todayIso = localTodayIso()

  const refreshData = () => {
    Promise.allSettled([api.getSessions(), api.getMyProfessorSubjects()]).then((res) => {
      if (res[0].status === 'fulfilled') setSessions(res[0].value)
      if (res[1].status === 'fulfilled') {
        setMySubjects(res[1].value)
        if (!sylSubj && res[1].value.length > 0) {
          setSylSubj(res[1].value[0].subjectCode)
        }
      }
    })
  }

  useEffect(() => {
    refreshData()
  }, [])

  // Minimal Experiments tab: ONLY experiments linked to this professor's sessions
  useEffect(() => {
    if (active !== 'experiments' || !chosenExpSubj) {
      setExpStatuses([])
      return
    }
    setLoadingExpStatus(true)
    setError(null)
    api
      .getMyProfessorExperimentStatus(chosenExpSubj)
      .then(setExpStatuses)
      .catch((err) => {
        setExpStatuses([])
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => setLoadingExpStatus(false))
  }, [active, chosenExpSubj])

  useEffect(() => {
    if (active !== 'syllabus' || !sylSubj) {
      setSylExps([])
      return
    }
    api.getExperiments(sylSubj).then(setSylExps).catch(() => setSylExps([]))
  }, [active, sylSubj])

  async function handleSaveExperiment(e: FormEvent) {
    e.preventDefault()
    if (!sylSubj) return
    setError(null)
    setSuccess(null)
    const payload = { exp_no: Number(expNo), title: expTitle.trim(), max_marks: Number(expMaxMarks) }
    try {
      if (editingExpId != null) {
        await api.updateExperiment(editingExpId, { ...payload, version: editingExpVer })
        setSuccess(`Updated experiment #${editingExpId}.`)
        setEditingExpId(null)
        setEditingExpVer(undefined)
      } else {
        const created = await api.addExperiment(sylSubj, payload)
        setSuccess(`Added Exp ${created.expNo}: ${created.title}.`)
      }
      setExpTitle('')
      setSylExps(await api.getExperiments(sylSubj))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      if (err instanceof ApiError && err.status === 409) {
        setEditingExpId(null)
        setEditingExpVer(undefined)
        setSylExps(await api.getExperiments(sylSubj).catch(() => []))
      }
    }
  }

  const subjectOptions = mySubjects.map((s) => ({ code: s.subjectCode, name: s.subjectName }))
  const todayCount = sessions.filter((s) => s.sessionDate.slice(0, 10) === todayIso).length

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: `Professor · ${facultyId}` }}
      navLabel="Professor sections"
      sections={SECTIONS}
      active={active}
      onSelect={(id) => {
        setActive(id)
        setError(null)
        setSuccess(null)
      }}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onOpenWorkbench={onOpenWorkbench}
      onSignOut={onSignOut}
    >
      <StatusBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null) }} />

      {active === 'about' && (
        <div className="space-y-6">
          <ProfileCard
            name={displayName}
            initials={displayInitials}
            idLine={facultyId}
            tag="Faculty"
            badge="Professor"
            fields={[
              { label: 'Full name', value: displayName },
              { label: 'Faculty ID', value: facultyId, mono: true },
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              {
                label: 'Assigned subjects',
                value: mySubjects.length ? mySubjects.map((s) => s.subjectCode).join(', ') : 'None assigned yet',
              },
              { label: "Today's sessions", value: `${todayCount} scheduled (${todayIso})`, mono: true },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'schedule' && (
        <ScheduleSquares session={session} sessions={sessions} onRefresh={refreshData} />
      )}

      {active === 'experiments' && (
        <div className="max-w-[760px] space-y-6">
          <div className="space-y-3">
            <p className="text-[14px] text-ink-muted">Your assigned subjects</p>
            <SubjectTiles
              subjects={subjectOptions}
              selectedCode={chosenExpSubj}
              onSelect={(code) => withViewTransition(() => setChosenExpSubj(code))}
              emptyMessage="No subjects are assigned to you yet."
            />
          </div>

          {chosenExpSubj && (
            <div className="reveal rounded-[16px] bg-paper border border-rule overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-rule text-[13px] font-medium text-ink-muted">
                    <th className="px-5 py-3.5">Experiment</th>
                    <th className="px-5 py-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule text-[15px]">
                  {loadingExpStatus && (
                    <tr>
                      <td colSpan={2} className="px-5 py-8 text-center text-ink-muted text-[14px]">
                        Loading…
                      </td>
                    </tr>
                  )}
                  {!loadingExpStatus &&
                    expStatuses.map((exp) => (
                      <tr key={exp.id}>
                        <td className="px-5 py-4 font-medium text-ink">
                          Exp {exp.expNo}: {exp.title}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <span
                            className={`inline-block text-[13px] font-bold px-3 py-1 rounded-full ${
                              exp.status === 'DONE'
                                ? 'bg-good/15 text-good'
                                : 'bg-warn/15 text-warn'
                            }`}
                          >
                            {exp.status === 'DONE' ? 'Done' : 'Remaining'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {!loadingExpStatus && expStatuses.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-5 py-8 text-center text-ink-muted text-[14px]">
                        No experiments are linked to your sessions for {chosenExpSubj} yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {active === 'syllabus' && (
        <div className="max-w-[880px] space-y-6">
          <div className="space-y-3">
            <p className="text-[14px] text-ink-muted">Choose an assigned subject to add or edit experiments</p>
            <SubjectTiles
              subjects={subjectOptions}
              selectedCode={sylSubj}
              onSelect={(code) => {
                setSylSubj(code)
                setEditingExpId(null)
                setEditingExpVer(undefined)
              }}
              emptyMessage="No subjects are assigned to you yet."
            />
          </div>

          {sylSubj && (
            <>
              <form
                onSubmit={handleSaveExperiment}
                className="rounded-[16px] bg-paper border border-rule p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <label className="block">
                  <span className="block mb-1.5 text-[12px] text-ink-muted">Exp no</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={expNo}
                    onChange={(e) => setExpNo(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="block mb-1.5 text-[12px] text-ink-muted">Title</span>
                  <input
                    required
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="e.g. SQL Joins and Views"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="block mb-1.5 text-[12px] text-ink-muted">Max marks</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={expMaxMarks}
                    onChange={(e) => setExpMaxMarks(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <div className="sm:col-span-4 flex gap-2 justify-end">
                  {editingExpId != null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpId(null)
                        setEditingExpVer(undefined)
                        setExpTitle('')
                      }}
                      className="h-10 px-4 rounded-[10px] border border-rule-strong bg-well text-[13px] text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button type="submit" className={btnPrimaryCls}>
                    {editingExpId != null ? 'Update experiment' : `Add experiment (${sylSubj})`}
                  </button>
                </div>
              </form>

              <div className="rounded-[16px] bg-paper border border-rule overflow-x-auto">
                <table className="w-full text-left border-collapse text-[14px]">
                  <thead>
                    <tr className="border-b border-rule text-[12.5px] font-medium text-ink-muted">
                      <th className="px-5 py-3">Exp</th>
                      <th className="px-3 py-3">Title</th>
                      <th className="px-3 py-3">Max marks</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {sylExps.map((exp) => (
                      <tr key={exp.id}>
                        <td className="px-5 py-3 font-mono font-semibold">Exp {exp.expNo}</td>
                        <td className="px-3 py-3">{exp.title}</td>
                        <td className="px-3 py-3 font-mono">{exp.maxMarks}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpId(exp.id)
                              setEditingExpVer(exp.version)
                              setExpNo(String(exp.expNo))
                              setExpTitle(exp.title)
                              setExpMaxMarks(String(exp.maxMarks))
                            }}
                            className="text-[13px] text-pine underline cursor-pointer"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                    {sylExps.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-6 text-center text-ink-muted">
                          No experiments for {sylSubj} yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </DashboardShell>
  )
}
