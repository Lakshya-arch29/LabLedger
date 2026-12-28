export interface FieldErrorItem {
  field: string
  rejectedValue: string | null
  message: string
}

export interface ApiErrorBody {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  path?: string
  fieldErrors?: FieldErrorItem[]
}

export class ApiError extends Error {
  status: number
  fieldErrors?: FieldErrorItem[]

  constructor(status: number, message: string, fieldErrors?: FieldErrorItem[]) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const AUTH_TOKEN_KEY = 'labledger-auth-token'
const PASSWORD_CHANGE_REQUIRED_KEY = 'labledger-password-change-required'
export const PASSWORD_CHANGE_EVENT = 'labledger-password-change-required'
let unauthorizedHandler: ((path: string) => void) | null = null

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(AUTH_TOKEN_KEY)
}

export function getPasswordChangeRequired(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(PASSWORD_CHANGE_REQUIRED_KEY) === 'true'
}

export function setPasswordChangeRequired(required: boolean): void {
  if (typeof window === 'undefined') return
  if (required) {
    window.localStorage.setItem(PASSWORD_CHANGE_REQUIRED_KEY, 'true')
  } else {
    window.localStorage.removeItem(PASSWORD_CHANGE_REQUIRED_KEY)
  }
  window.dispatchEvent(new Event(PASSWORD_CHANGE_EVENT))
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return
  if (token) {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  } else {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    setPasswordChangeRequired(false)
  }
}

export function setUnauthorizedHandler(handler: ((path: string) => void) | null): void {
  unauthorizedHandler = handler
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken()
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })

  if (res.status === 401 && path !== '/api/auth/login') {
    console.warn(`[LabLedger] Received 401 Unauthorized from ${path}; clearing session.`)
    setAuthToken(null)
    unauthorizedHandler?.(path)
  }

  if (res.status === 204) {
    return undefined as T
  }

  const text = await res.text()
  let parsed: unknown = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = text
    }
  }

  if (!res.ok) {
    if (parsed && typeof parsed === 'object') {
      const err = parsed as ApiErrorBody
      const details = err.fieldErrors?.length
        ? err.fieldErrors.map((f) => `${f.field}: ${f.message}`).join('; ')
        : ''
      const msg = [err.message || err.error || `HTTP ${res.status}`, details].filter(Boolean).join(' — ')
      throw new ApiError(res.status, msg, err.fieldErrors)
    }
    throw new ApiError(res.status, typeof parsed === 'string' && parsed ? parsed : `HTTP ${res.status}`)
  }

  return parsed as T
}

/* ---------- Types matching Spring Boot DTOs ---------- */

export type RoleEnum = 'HOD' | 'PROFESSOR' | 'LAB_ASSISTANT' | 'STUDENT'
export type AttendanceStatus = 'PRESENT' | 'ABSENT'

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  username: string
  role: RoleEnum
  message: string
  passwordChangeRequired?: boolean
}

export interface AuthMeResponse {
  id: number
  username: string
  email?: string
  dob?: string | null
  role: RoleEnum
  active: boolean
  name?: string | null
  rollNo?: string | null
  batchName?: string | null
  facultyId?: string | null
  staffId?: string | null
}

export interface ChangePasswordRequest {
  oldPassword: string
  newPassword: string
}

export interface UserItem {
  id: number
  username: string
  email?: string
  dob?: string | null
  role: RoleEnum
  active: boolean
  createdAt: string
  version?: number
}

export interface UserDirectoryEntry {
  username: string
  email: string
  role: RoleEnum
  active: boolean
  version: number
  name: string | null
  identifier: string | null
  assigned: string[]
}

export interface CreateUserResponse {
  username: string
  email?: string
  dob?: string | null
  role: RoleEnum
  createdAt: string
  message?: string
}

export interface StudentItem {
  username?: string
  rollNo: string
  name: string
  batchName: string
}

export interface ProfessorItem {
  username: string
  facultyId: string
  name: string
  message?: string
}

export interface LabAssistantItem {
  username: string
  staffId: string
  name: string
  message?: string
}

export interface BatchItem {
  id: number
  name: string
}

export interface SubjectItem {
  code: string
  name: string
}

export interface LabItem {
  name: string
  assistant_Name?: string
  Assistant_Name?: string
  staff_id: string
  version?: number
}

export interface ProfessorSubjectItem {
  id: number
  professorId: number
  professorName: string
  facultyId: string
  subjectId: number
  subjectCode: string
  subjectName: string
}

export interface LabSessionItem {
  id: number
  professorSubjectId: number
  labId: number
  labName: string
  facultyId: string
  professorName: string
  batchId: number
  batchName: string
  subjectId: number
  subjectCode: string
  subjectName: string
  experimentId?: number | null
  experimentNo?: number | null
  experimentTitle?: string | null
  sessionDate: string
  startTime: string
  endTime: string
  version?: number
  message?: string
}

export interface ProfessorExperimentStatusItem {
  id: number
  subjectId: number
  subjectCode: string
  subjectName: string
  expNo: number
  title: string
  maxMarks: number
  version?: number
  status: 'DONE' | 'REMAINING'
  gradedCount: number
}

export interface ExperimentItem {
  id: number
  subjectId: number
  subjectCode: string
  subjectName: string
  expNo: number
  title: string
  maxMarks: number
  version?: number
  message?: string
}

export interface SessionRosterResponse {
  sessionId: number
  labName: string
  batchName: string
  subjectCode: string
  subjectName: string
  sessionDate: string
  startTime: string
  endTime: string
  attendanceMarked: boolean
  students: { rollNo: string; name: string }[]
}

export interface AttendanceRecord {
  rollNo: string
  studentName: string
  status: AttendanceStatus
  markedByStaffId: string
  markedAt: string
  version?: number
}

export interface SessionAttendanceResponse {
  sessionId: number
  batchName: string
  subjectCode: string
  sessionDate: string
  totalStudents: number
  presentCount: number
  absentCount: number
  records: AttendanceRecord[]
}

export interface StudentAttendanceResponse {
  rollNo: string
  studentName: string
  batchName: string
  totalSessions: number
  presentCount: number
  absentCount: number
  overallPercentage: number
  subjects: {
    subjectCode: string
    subjectName: string
    totalSessions: number
    presentCount: number
    absentCount: number
    percentage: number
  }[]
}

export interface AttendanceCalendarDay {
  sessionId: number
  date: string
  startTime: string
  endTime: string
  status: AttendanceStatus
}

export interface StudentExperimentMarkOverview {
  experimentId: number
  expNo: number
  title: string
  maxMarks: number
  marksId: number | null
  marksObtained: number | null
  version: number | null
  scheduledDate: string | null
  batchGradedCount: number
  batchAverage: number | null
  standing: 'AHEAD' | 'ON_TRACK' | 'BEHIND' | null
}

export interface BatchAttendanceSummaryResponse {
  batchId: number
  batchName: string
  subjectCode: string | null
  subjectName: string | null
  students: {
    rollNo: string
    studentName: string
    totalSessions: number
    presentCount: number
    absentCount: number
    percentage: number
  }[]
}

export interface MarkItem {
  id: number | null
  studentId: number
  rollNo: string
  studentName: string
  batchName: string
  experimentId: number
  expNo: number
  experimentTitle: string
  subjectCode: string
  subjectName: string
  maxMarks: number
  marksObtained: number | null
  entered: boolean | null
  enteredByStaffId: string | null
  enteredByName: string | null
  enteredAt: string | null
  version?: number | null
  message?: string
}

export interface MarksAuditItem {
  id: number
  marksId: number
  rollNo: string
  studentName: string
  experimentId: number
  expNo: number
  experimentTitle: string
  subjectCode: string
  subjectName: string
  oldValue: number | null
  newValue: number
  changedByStaffId: string
  changedByName: string
  changedAt: string
}

/* ---------- API calls ---------- */

export const api = {
  // Auth
  login: (body: LoginRequest) =>
    request<LoginResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<AuthMeResponse>('/api/auth/me'),
  changePassword: (body: ChangePasswordRequest) =>
    request<{ message: string }>('/api/auth/change-password', { method: 'POST', body: JSON.stringify(body) }),

  // Users & profiles
  getUsers: () => request<UserItem[]>('/api/users'),
  getUserDirectory: (role?: RoleEnum) => {
    const qs = role ? `?role=${encodeURIComponent(role)}` : ''
    return request<UserDirectoryEntry[]>(`/api/users/directory${qs}`)
  },
  createUser: (body: { username: string; email: string; dob?: string; role: RoleEnum }) =>
    request<CreateUserResponse>('/api/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUserEmail: (username: string, body: { email: string; version?: number }) =>
    request<CreateUserResponse>(`/api/users/${encodeURIComponent(username)}/email`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getStudents: () => request<StudentItem[]>('/api/students'),
  getStudent: (rollNo: string) => request<StudentItem>(`/api/students/${encodeURIComponent(rollNo)}`),
  createStudent: (body: { username: string; name: string; division: string }) =>
    request<StudentItem>('/api/students', { method: 'POST', body: JSON.stringify(body) }),

  getProfessors: () => request<ProfessorItem[]>('/api/professor'),
  createProfessor: (body: { username: string; facultyId: string; name: string }) =>
    request<ProfessorItem>('/api/professor', { method: 'POST', body: JSON.stringify(body) }),

  getLabAssistants: () => request<LabAssistantItem[]>('/api/lab-assistants'),
  createLabAssistant: (body: { username: string; staffId: string; name: string }) =>
    request<LabAssistantItem>('/api/lab-assistants', { method: 'POST', body: JSON.stringify(body) }),

  // Batches & subjects
  getBatches: () => request<BatchItem[]>('/api/batch'),
  getBatchStudents: (batchId: number) => request<StudentItem[]>(`/api/batch/${batchId}/students`),
  getSubjects: () => request<SubjectItem[]>('/api/subject'),

  // Labs
  getLabs: () => request<LabItem[]>('/api/labs'),
  createLab: (body: { name: string }) => request<LabItem>('/api/labs', { method: 'POST', body: JSON.stringify(body) }),
  deleteLab: (name: string) => request<void>(`/api/labs/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  changeLabAssistant: (labName: string, staffId: string, version?: number) => {
    const qs = version != null ? `?version=${encodeURIComponent(String(version))}` : ''
    return request<LabItem>(`/api/labs/${encodeURIComponent(labName)}/assistant/${encodeURIComponent(staffId)}${qs}`, {
      method: 'PUT',
    })
  },
  getSubjectProfessors: (subjectName: string) =>
    request<ProfessorSubjectItem[]>(`/api/subject/${encodeURIComponent(subjectName)}/professors`),
  assignProfessorToSubject: (subjectName: string, facultyId: string) =>
    request<ProfessorSubjectItem>(
      `/api/subject/${encodeURIComponent(subjectName)}/professors/${encodeURIComponent(facultyId)}`,
      { method: 'POST' },
    ),
  removeProfessorFromSubject: (subjectName: string, facultyId: string) =>
    request<void>(
      `/api/subject/${encodeURIComponent(subjectName)}/professors/${encodeURIComponent(facultyId)}`,
      { method: 'DELETE' },
    ),

  // Lab sessions
  getSessions: (filters?: { labId?: string; batchId?: string; date?: string }) => {
    const params = new URLSearchParams()
    if (filters?.labId) params.set('labId', filters.labId)
    if (filters?.batchId) params.set('batchId', filters.batchId)
    if (filters?.date) params.set('date', filters.date)
    const qs = params.toString()
    return request<LabSessionItem[]>(`/api/sessions${qs ? `?${qs}` : ''}`)
  },
  getSession: (id: number) => request<LabSessionItem>(`/api/sessions/${id}`),
  createSession: (body: {
    faculty_id: string
    lab_name?: string
    batch_name: string
    subject_name: string
    experimentId?: number | null
    sessionDate: string
    startTime: string
    endTime: string
  }) => request<LabSessionItem>('/api/sessions', { method: 'POST', body: JSON.stringify(body) }),
  updateSession: (
    id: number,
    body: {
      faculty_id: string
      lab_name?: string
      batch_name: string
      subject_name: string
      experimentId?: number | null
      sessionDate: string
      startTime: string
      endTime: string
      version?: number
    },
  ) => request<LabSessionItem>(`/api/sessions/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteSession: (id: number) => request<void>(`/api/sessions/${id}`, { method: 'DELETE' }),
  getStudentSessions: (rollNo: string) =>
    request<LabSessionItem[]>(`/api/students/${encodeURIComponent(rollNo)}/sessions`),

  // Professor self views
  getMyProfessorSubjects: () => request<ProfessorSubjectItem[]>('/api/professor/me/subjects'),
  getMyProfessorExperimentStatus: (subjectName: string) =>
    request<ProfessorExperimentStatusItem[]>(
      `/api/professor/me/subjects/${encodeURIComponent(subjectName)}/experiments/status`,
    ),

  // Attendance
  getSessionRoster: (sessionId: number) => request<SessionRosterResponse>(`/api/sessions/${sessionId}/roster`),
  submitAttendance: (sessionId: number, body: { staffId: string; records: { rollNo: string; status: AttendanceStatus }[] }) =>
    request<SessionAttendanceResponse>(`/api/sessions/${sessionId}/attendance`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateAttendance: (
    sessionId: number,
    body: { staffId: string; records: { rollNo: string; status: AttendanceStatus; version?: number }[] },
  ) =>
    request<SessionAttendanceResponse>(`/api/sessions/${sessionId}/attendance`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getSessionAttendance: (sessionId: number) =>
    request<SessionAttendanceResponse>(`/api/sessions/${sessionId}/attendance`),
  getStudentAttendance: (rollNo: string, subjectName?: string) => {
    const qs = subjectName?.trim() ? `?subjectName=${encodeURIComponent(subjectName.trim())}` : ''
    return request<StudentAttendanceResponse>(`/api/students/${encodeURIComponent(rollNo)}/attendance${qs}`)
  },
  getStudentAttendanceCalendar: (rollNo: string, subjectName: string, month: string) =>
    request<AttendanceCalendarDay[]>(
      `/api/students/${encodeURIComponent(rollNo)}/attendance/calendar?subjectName=${encodeURIComponent(subjectName)}&month=${encodeURIComponent(month)}`,
    ),
  getBatchAttendance: (batchId: number, subjectName?: string) => {
    const qs = subjectName?.trim() ? `?subjectName=${encodeURIComponent(subjectName.trim())}` : ''
    return request<BatchAttendanceSummaryResponse>(`/api/batches/${batchId}/attendance${qs}`)
  },

  // Experiments
  getExperiments: (subjectName: string) =>
    request<ExperimentItem[]>(`/api/subjects/${encodeURIComponent(subjectName)}/experiments`),
  addExperiment: (subjectName: string, body: { exp_no: number; title: string; max_marks: number }) =>
    request<ExperimentItem>(`/api/subjects/${encodeURIComponent(subjectName)}/experiments`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateExperiment: (id: number, body: { exp_no: number; title: string; max_marks: number; version?: number }) =>
    request<ExperimentItem>(`/api/experiments/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Marks & audit
  putSingleMark: (
    experimentId: number,
    rollNo: string,
    body: { marksObtained: number; staffId: string; version?: number | null },
  ) =>
    request<MarkItem>(`/api/experiments/${experimentId}/marks/${encodeURIComponent(rollNo)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  bulkEnterMarks: (
    experimentId: number,
    body: { staffId: string; batchName?: string; entries: { rollNo: string; marksObtained: number }[] },
  ) =>
    request<MarkItem[]>(`/api/experiments/${experimentId}/marks`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getStudentMarks: (rollNo: string, subjectName?: string) => {
    const qs = subjectName?.trim() ? `?subjectName=${encodeURIComponent(subjectName.trim())}` : ''
    return request<MarkItem[]>(`/api/students/${encodeURIComponent(rollNo)}/marks${qs}`)
  },
  getStudentMarksOverview: (rollNo: string, subjectName: string) =>
    request<StudentExperimentMarkOverview[]>(
      `/api/students/${encodeURIComponent(rollNo)}/marks/overview?subjectName=${encodeURIComponent(subjectName)}`,
    ),
  getExperimentMarksByBatch: (experimentId: number, batchName: string) =>
    request<MarkItem[]>(`/api/experiments/${experimentId}/marks?batchName=${encodeURIComponent(batchName)}`),
  getMarkHistory: (marksId: number) => request<MarksAuditItem[]>(`/api/marks/${marksId}/history`),
  getRemainingExperiments: (rollNo: string, subjectName?: string) => {
    const qs = subjectName?.trim() ? `?subjectName=${encodeURIComponent(subjectName.trim())}` : ''
    return request<ExperimentItem[]>(`/api/students/${encodeURIComponent(rollNo)}/experiments/remaining${qs}`)
  },
}
