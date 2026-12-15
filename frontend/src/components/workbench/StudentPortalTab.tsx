import { useEffect, useState } from 'react'
import {
  api,
  type ExperimentItem,
  type LabSessionItem,
  type MarkItem,
  type StudentAttendanceResponse,
  type StudentItem,
  type SubjectItem,
} from '../../lib/api'
import { Field, Panel, btnPrimaryCls, inputCls } from './ui'
import type { VerifiedSession } from '../../types/auth'

interface Props {
  session: VerifiedSession
  onError: (err: unknown) => void
}

export default function StudentPortalTab({ session, onError }: Props) {
  const isStudent = session.role.id === 'student'
  const canListStudents = session.role.id === 'hod' || session.role.id === 'professor'

  const [students, setStudents] = useState<StudentItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])

  const [rollNo, setRollNo] = useState(() => (isStudent ? session.user?.rollNo ?? '' : ''))
  const [subjectFilter, setSubjectFilter] = useState('')

  const [profile, setProfile] = useState<StudentItem | null>(null)
  const [sessions, setSessions] = useState<LabSessionItem[]>([])
  const [attendance, setAttendance] = useState<StudentAttendanceResponse | null>(null)
  const [marks, setMarks] = useState<MarkItem[]>([])
  const [remaining, setRemaining] = useState<ExperimentItem[]>([])

  useEffect(() => {
    const tasks: [Promise<StudentItem[]>, Promise<SubjectItem[]>] = [
      canListStudents ? api.getStudents() : Promise.resolve([]),
      api.getSubjects(),
    ]
    Promise.allSettled(tasks).then((res) => {
      if (canListStudents && res[0].status === 'fulfilled') {
        setStudents(res[0].value)
        if (!rollNo && res[0].value.length > 0) setRollNo(res[0].value[0].rollNo)
      }
      if (res[1].status === 'fulfilled') setSubjects(res[1].value)
    })
  }, [canListStudents])

  async function loadStudentData(targetRoll: string, subj: string) {
    if (!targetRoll.trim()) return
    try {
      const [p, sess, att, m, rem] = await Promise.all([
        api.getStudent(targetRoll.trim()),
        api.getStudentSessions(targetRoll.trim()),
        api.getStudentAttendance(targetRoll.trim(), subj || undefined),
        api.getStudentMarks(targetRoll.trim(), subj || undefined),
        api.getRemainingExperiments(targetRoll.trim(), subj || undefined),
      ])
      setProfile(p)
      setSessions(sess)
      setAttendance(att)
      setMarks(m)
      setRemaining(rem)
    } catch (err) {
      onError(err)
    }
  }

  useEffect(() => {
    if (rollNo) {
      loadStudentData(rollNo, subjectFilter)
    }
  }, [rollNo, subjectFilter])

  return (
    <div className="space-y-6">
      <Panel
        title="Student Portal (Live Database)"
        subtitle={
          isStudent
            ? 'Your live sessions, attendance %, marks, and remaining experiments.'
            : 'Inspect a student roll number for sessions, attendance %, marks, and remaining experiments.'
        }
        action={
          <button type="button" onClick={() => loadStudentData(rollNo, subjectFilter)} className={btnPrimaryCls}>
            Reload
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Student Roll No">
            {isStudent ? (
              <input
                className={inputCls}
                value={rollNo ? `${rollNo} — ${session.user?.name ?? session.user?.username ?? ''}` : ''}
                readOnly
              />
            ) : canListStudents ? (
              <select className={inputCls} value={rollNo} onChange={(e) => setRollNo(e.target.value)}>
                <option value="">Select student</option>
                {students.map((s) => (
                  <option key={s.rollNo} value={s.rollNo}>
                    Roll {s.rollNo} — {s.name} ({s.batchName})
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={inputCls}
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="Enter student roll no (e.g. 1)"
              />
            )}
          </Field>
          <Field label="Subject Filter (optional)">
            <select className={inputCls} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </Field>
        </div>

        {profile && (
          <div className="mt-4 p-4 border border-rule bg-canvas/50 grid grid-cols-2 sm:grid-cols-4 gap-4 text-[13px]">
            <div>
              <p className="font-mono text-[10px] uppercase text-ink-faint">Name</p>
              <p className="font-medium">{profile.name}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-ink-faint">Roll No</p>
              <p className="font-mono">{profile.rollNo}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-ink-faint">Batch</p>
              <p className="font-mono">{profile.batchName}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-ink-faint">Overall Attendance</p>
              <p className="font-mono font-medium">
                {attendance ? `${attendance.overallPercentage}% (${attendance.presentCount}/${attendance.totalSessions})` : '—'}
              </p>
            </div>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Attendance by Subject" subtitle="GET /api/students/{rollNo}/attendance">
          <div className="border border-rule overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">Present / Total</th>
                  <th className="px-3 py-2 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {(attendance?.subjects ?? []).map((sub) => (
                  <tr key={sub.subjectCode} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2">
                      {sub.subjectName} <span className="font-mono text-[11.5px] text-ink-muted">({sub.subjectCode})</span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[12px]">
                      {sub.presentCount} / {sub.totalSessions}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[12px]">{sub.percentage}%</td>
                  </tr>
                ))}
                {(!attendance || attendance.subjects.length === 0) && (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-center text-ink-faint">
                      No attendance recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title={`Scheduled Lab Sessions (${sessions.length})`} subtitle="GET /api/students/{rollNo}/sessions">
          <div className="border border-rule overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">Lab</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[12px]">{s.sessionDate}</td>
                    <td className="px-3 py-2 font-mono text-[12px]">
                      {s.startTime}–{s.endTime}
                    </td>
                    <td className="px-3 py-2">{s.subjectCode}</td>
                    <td className="px-3 py-2">{s.labName}</td>
                  </tr>
                ))}
                {sessions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-center text-ink-faint">
                      No sessions scheduled for this student's batch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title={`Marks (${marks.length})`} subtitle="GET /api/students/{rollNo}/marks">
          <div className="border border-rule overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">Experiment</th>
                  <th className="px-3 py-2 text-right">Marks</th>
                </tr>
              </thead>
              <tbody>
                {marks.map((m) => (
                  <tr key={`${m.experimentId}-${m.rollNo}`} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[12px]">{m.subjectCode}</td>
                    <td className="px-3 py-2">
                      Exp {m.expNo}: {m.experimentTitle}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[12px]">
                      {m.marksObtained} / {m.maxMarks}
                    </td>
                  </tr>
                ))}
                {marks.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-center text-ink-faint">
                      No marks entered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title={`Remaining Experiments (${remaining.length})`}
          subtitle="GET /api/students/{rollNo}/experiments/remaining"
        >
          <div className="border border-rule overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-well border-b border-rule font-mono text-[10px] uppercase text-ink-faint">
                <tr>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">Experiment</th>
                  <th className="px-3 py-2 text-right">Max Marks</th>
                </tr>
              </thead>
              <tbody>
                {remaining.map((exp) => (
                  <tr key={exp.id} className="border-b border-rule last:border-b-0">
                    <td className="px-3 py-2 font-mono text-[12px]">{exp.subjectCode}</td>
                    <td className="px-3 py-2">
                      Exp {exp.expNo}: {exp.title}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[12px]">{exp.maxMarks}</td>
                  </tr>
                ))}
                {remaining.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-center text-ink-faint">
                      All experiments graded!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  )
}
