import type { AuthMeResponse, RoleEnum } from '../lib/api'

export type RoleId = 'professor' | 'student' | 'lab_assistant' | 'hod'

export interface RoleConfig {
  id: RoleId
  index: string
  label: string
  shortCode: string
  tagline: string
  idLabel: string
  idPlaceholder: string
  sampleId: string
  sampleName: string
  sampleScope: string
}

export interface VerifiedSession {
  role: RoleConfig
  identifier: string
  verifiedAt: string
  ledgerToken: string
  accessToken?: string
  user?: AuthMeResponse
}

export const ROLES: RoleConfig[] = [
  {
    id: 'professor',
    index: '01',
    label: 'Professor',
    shortCode: 'FACULTY',
    tagline: 'Plans & oversight',
    idLabel: 'Username',
    idPlaceholder: 'FAC-2041',
    sampleId: 'FAC-2041',
    sampleName: 'Prof. Anil Kulkarni',
    sampleScope: 'Computer Engineering · COMP-C1 to C4',
  },
  {
    id: 'student',
    index: '02',
    label: 'Student',
    shortCode: 'ENROLLED',
    tagline: 'Marks & attendance',
    idLabel: 'Username',
    idPlaceholder: 'COMP-C3-042',
    sampleId: 'COMP-C3-042',
    sampleName: 'Lakshya Sharma',
    sampleScope: 'Batch COMP-C3 · Semester III',
  },
  {
    id: 'lab_assistant',
    index: '03',
    label: 'Lab Assistant',
    shortCode: 'LAB STAFF',
    tagline: 'Sessions & entry',
    idLabel: 'Username',
    idPlaceholder: 'LAB-108',
    sampleId: 'LAB-108',
    sampleName: 'Sanjay Patwardhan',
    sampleScope: 'Systems Labs 3 & 1 · COMP-C1, C3, C4',
  },
  {
    id: 'hod',
    index: '04',
    label: 'HOD',
    shortCode: 'ADMIN',
    tagline: 'Department registry',
    idLabel: 'Username',
    idPlaceholder: 'hod',
    sampleId: 'hod',
    sampleName: 'Dr. M. Nadkarni',
    sampleScope: 'Computer Engineering · All Batches',
  },
]

const BACKEND_ROLE_TO_ID: Record<RoleEnum, RoleId> = {
  PROFESSOR: 'professor',
  STUDENT: 'student',
  LAB_ASSISTANT: 'lab_assistant',
  HOD: 'hod',
}

export function roleConfigForBackendRole(role: RoleEnum): RoleConfig {
  const targetId = BACKEND_ROLE_TO_ID[role]
  return ROLES.find((r) => r.id === targetId) ?? ROLES[0]
}
