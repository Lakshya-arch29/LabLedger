import { useEffect, useState } from 'react'
import type { VerifiedSession } from '../types/auth'
import type { ThemeMode } from '../components/ThemeToggle'
import DashboardShell, { type ShellSection } from '../components/DashboardShell'
import ProfileCard from '../components/ProfileCard'
import ChangePasswordCard from '../components/ChangePasswordCard'
import ScheduleSquares from '../components/ScheduleSquares'
import SubjectTiles from '../components/SubjectTiles'
import HodRegistryTab from '../components/workbench/HodRegistryTab'
import SessionsExperimentsTab from '../components/workbench/SessionsExperimentsTab'
import AttendanceTab from '../components/workbench/AttendanceTab'
import MarksAuditTab from '../components/workbench/MarksAuditTab'
import HodDirectory from '../components/HodDirectory'
import { StatusBanner } from '../components/workbench/ui'
import { api, type ExperimentItem, type LabSessionItem, type SubjectItem } from '../lib/api'
import { withViewTransition } from '../lib/viewTransition'

type SectionId = 'about' | 'schedule' | 'experiments' | 'registry' | 'manage-sessions' | 'audits' | 'directory'

const SECTIONS: ShellSection<SectionId>[] = [
  { id: 'about', label: 'About', title: 'About' },
  { id: 'schedule', label: 'Schedule', title: 'Schedule' },
  { id: 'experiments', label: 'Experiments', title: 'Experiments' },
  { id: 'registry', label: 'Registry', title: 'Registry & admission' },
  { id: 'manage-sessions', label: 'Manage sessions', title: 'Schedule & syllabus' },
  { id: 'audits', label: 'Audits', title: 'Attendance & marks audit' },
  { id: 'directory', label: 'Directory', title: 'All users' },
]

interface HodPageProps {
  session: VerifiedSession
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenWorkbench?: () => void
  onSignOut: () => void
}

export default function HodPage({ session, theme, onToggleTheme, onOpenWorkbench, onSignOut }: HodPageProps) {
  const [active, setActive] = useState<SectionId>('about')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [chosenExpSubj, setChosenExpSubj] = useState('')
  const [expList, setExpList] = useState<{ exp: ExperimentItem; done: boolean }[]>([])
  const [loadingExps, setLoadingExps] = useState(false)
  const [counts, setCounts] = useState({
    batches: 0,
    students: 0,
    subjects: 0,
    professors: 0,
    assistants: 0,
    labs: 0,
    sessions: 0,
    users: 0,
  })

  const loadOverview = () => {
    Promise.allSettled([
      api.getBatches(),
      api.getStudents(),
      api.getSubjects(),
      api.getProfessors(),
      api.getLabAssistants(),
      api.getLabs(),
      api.getSessions(),
      api.getUsers(),
    ]).then((res) => {
      const subjs = res[2].status === 'fulfilled' ? res[2].value : []
      const sess = res[6].status === 'fulfilled' ? res[6].value : []
      setSubjects(subjs)
      setSessions(sess)
      setCounts({
        batches: res[0].status === 'fulfilled' ? res[0].value.length : 0,
        students: res[1].status === 'fulfilled' ? res[1].value.length : 0,
        subjects: subjs.length,
        professors: res[3].status === 'fulfilled' ? res[3].value.length : 0,
        assistants: res[4].status === 'fulfilled' ? res[4].value.length : 0,
        labs: res[5].status === 'fulfilled' ? res[5].value.length : 0,
        sessions: sess.length,
        users: res[7].status === 'fulfilled' ? res[7].value.length : 0,
      })
    })
  }

  useEffect(() => {
    loadOverview()
  }, [active === 'about' || active === 'schedule'])

  useEffect(() => {
    if (active !== 'experiments' || !chosenExpSubj) {
      setExpList([])
      return
    }
    setLoadingExps(true)
    Promise.all([api.getExperiments(chosenExpSubj), api.getBatches()])
      .then(async ([exps, batches]) => {
        const rows = await Promise.all(
          exps.map(async (exp) => {
            // Check if any batch has marks entered for this experiment
            const checks = await Promise.all(
              batches.map((b) =>
                api
                  .getExperimentMarksByBatch(exp.id, b.name)
                  .then((m) => m.some((r) => r.entered))
                  .catch(() => false),
              ),
            )
            return { exp, done: checks.some(Boolean) }
          }),
        )
        setExpList(rows)
      })
      .catch((err) => {
        setExpList([])
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => setLoadingExps(false))
  }, [active, chosenExpSubj])

  const displayName = session.user?.name || session.user?.username || session.identifier
  const displayInitials = displayName.slice(0, 2).toUpperCase()
  const handleError = (err: unknown) => {
    setSuccess(null)
    setError(err instanceof Error ? err.message : String(err))
  }
  const handleSuccess = (msg: string) => {
    setError(null)
    setSuccess(msg)
  }

  return (
    <DashboardShell
      user={{ name: displayName, initials: displayInitials, caption: 'Head of Department' }}
      navLabel="HOD sections"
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
            idLine={session.user?.username || session.identifier}
            tag="HOD"
            badge="Head of Department"
            fields={[
              { label: 'Username', value: session.user?.username || session.identifier, mono: true },
              { label: 'Email', value: session.user?.email || '—' },
              { label: 'Students', value: `${counts.students}`, mono: true },
              { label: 'Professors', value: `${counts.professors}`, mono: true },
              { label: 'Lab assistants', value: `${counts.assistants}`, mono: true },
              { label: 'Labs / Sessions', value: `${counts.labs} labs · ${counts.sessions} sessions`, mono: true },
            ]}
          />
          <ChangePasswordCard />
        </div>
      )}

      {active === 'schedule' && (
        <ScheduleSquares session={session} sessions={sessions} onRefresh={loadOverview} />
      )}

      {active === 'experiments' && (
        <div className="max-w-[760px] space-y-6">
          <div className="space-y-3">
            <p className="text-[14px] text-ink-muted">Choose a subject</p>
            <SubjectTiles
              subjects={subjects}
              selectedCode={chosenExpSubj}
              onSelect={(code) => withViewTransition(() => setChosenExpSubj(code))}
              emptyMessage="No subjects configured yet."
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
                  {loadingExps && (
                    <tr>
                      <td colSpan={2} className="px-5 py-8 text-center text-ink-muted text-[14px]">
                        Loading…
                      </td>
                    </tr>
                  )}
                  {!loadingExps &&
                    expList.map(({ exp, done }) => (
                      <tr key={exp.id}>
                        <td className="px-5 py-4 font-medium text-ink">
                          Exp {exp.expNo}: {exp.title}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <span
                            className={`inline-block text-[13px] font-bold px-3 py-1 rounded-full ${
                              done ? 'bg-good/15 text-good' : 'bg-warn/15 text-warn'
                            }`}
                          >
                            {done ? 'Done' : 'Remaining'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {!loadingExps && expList.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-5 py-8 text-center text-ink-muted text-[14px]">
                        No experiments found for {chosenExpSubj}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {active === 'registry' && <HodRegistryTab onSuccess={handleSuccess} onError={handleError} />}
      {active === 'manage-sessions' && (
        <SessionsExperimentsTab session={session} onSuccess={handleSuccess} onError={handleError} />
      )}
      {active === 'audits' && (
        <div className="space-y-6">
          <AttendanceTab session={session} onSuccess={handleSuccess} onError={handleError} />
          <MarksAuditTab session={session} onSuccess={handleSuccess} onError={handleError} />
        </div>
      )}
      {active === 'directory' && <HodDirectory onSuccess={handleSuccess} onError={handleError} />}
    </DashboardShell>
  )
}
