import { SEMESTER_YEAR, TODAY, addDays, isOnOrBefore } from '../lib/dates'
import { getMarkEntry } from './ledgerStore'
import { STUDENT_PROFILE } from './student'

/** The signed-in student's batch, used to look up marks recorded by the lab assistant. */
const STUDENT_BATCH = STUDENT_PROFILE.batch

/** Experiments per subject. Adjust per subject later. */
export const EXPERIMENTS_PER_SUBJECT = 10
export const MAX_MARKS = 100

export interface Staff {
  name: string
  id: string
}

export interface SubjectPlan {
  code: string
  name: string
  professor: Staff
  assistant: Staff
  lab: string
  firstSession: Date
  intervalDays: number
  experiments: string[]
  marks: number[]
  /** Experiment numbers whose marks the assistant has not entered yet */
  heldBack: number[]
}

const PATWARDHAN: Staff = { name: 'S. Patwardhan', id: 'LAB-108' }
const MORE: Staff = { name: 'K. More', id: 'LAB-112' }

export const SUBJECT_PLANS: SubjectPlan[] = [
  {
    code: 'Maths-III',
    name: 'Engineering Mathematics III',
    professor: { name: 'Prof. S. Rao', id: 'FAC-2017' },
    assistant: MORE,
    lab: 'Tutorial Room 204',
    firstSession: new Date(SEMESTER_YEAR, 6, 22),
    intervalDays: 14,
    experiments: [
      'Laplace transforms of standard functions',
      'Inverse Laplace transforms by partial fractions',
      'Solving ODEs using Laplace transforms',
      'Fourier series of periodic functions',
      'Half-range Fourier series',
      'Analytic functions and Cauchy–Riemann equations',
      'Conformal mapping and bilinear transformations',
      'Eigenvalues and eigenvectors',
      'Cayley–Hamilton theorem and applications',
      'Line and surface integrals',
    ],
    marks: [88, 84, 91, 79, 86, 82, 90, 85, 87, 83],
    heldBack: [],
  },
  {
    code: 'DBMS',
    name: 'Database Management Systems',
    professor: { name: 'Prof. A. Kulkarni', id: 'FAC-2041' },
    assistant: PATWARDHAN,
    lab: 'Systems Lab 3',
    firstSession: new Date(SEMESTER_YEAR, 6, 24),
    intervalDays: 14,
    experiments: [
      'ER diagram for a library management system',
      'Mapping the ER model to a relational schema',
      'DDL commands: CREATE, ALTER, DROP',
      'DML commands and integrity constraints',
      'Joins and nested subqueries',
      'Aggregate functions, GROUP BY and HAVING',
      'Views and indexes',
      'Triggers in PL/SQL',
      'Normalisation up to 3NF and BCNF',
      'Transactions and concurrency control',
    ],
    marks: [92, 85, 88, 90, 81, 0, 86, 0, 84, 80],
    heldBack: [6, 8],
  },
  {
    code: 'DLDCA',
    name: 'Digital Logic & Computer Architecture',
    professor: { name: 'Prof. R. Menon', id: 'FAC-2033' },
    assistant: PATWARDHAN,
    lab: 'Systems Lab 2',
    firstSession: new Date(SEMESTER_YEAR, 6, 29),
    intervalDays: 15,
    experiments: [
      'Verification of basic logic gates',
      'Universal gates: NAND and NOR implementations',
      'Half adder and full adder',
      'Multiplexer and demultiplexer',
      'Encoder and decoder circuits',
      'Flip-flops: SR, JK, D and T',
      'Shift registers',
      'Asynchronous counters',
      "Booth's multiplication algorithm",
      'Restoring division algorithm',
    ],
    marks: [78, 74, 81, 69, 0, 76, 72, 80, 75, 77],
    heldBack: [5],
  },
  {
    code: 'DSUJ',
    name: 'Data Structures using Java',
    professor: { name: 'Prof. N. Iyer', id: 'FAC-2052' },
    assistant: MORE,
    lab: 'Programming Lab 1',
    firstSession: new Date(SEMESTER_YEAR, 6, 21),
    intervalDays: 14,
    experiments: [
      'Stack implementation using arrays',
      'Infix to postfix conversion',
      'Queue and circular queue',
      'Singly linked list operations',
      'Doubly linked list',
      'Binary search tree and traversals',
      'Graph traversal: BFS and DFS',
      'Hashing with collision resolution',
      'Quick sort and merge sort',
      'Priority queue using heaps',
    ],
    marks: [95, 91, 89, 93, 90, 94, 88, 92, 90, 91],
    heldBack: [],
  },
  {
    code: 'UHV',
    name: 'Universal Human Values',
    professor: { name: 'Prof. P. Joshi', id: 'FAC-2068' },
    assistant: MORE,
    lab: 'Seminar Hall B',
    firstSession: new Date(SEMESTER_YEAR, 7, 1),
    intervalDays: 16,
    experiments: [
      'Self-exploration and natural acceptance',
      'Understanding happiness and prosperity',
      'Harmony in the self',
      'Harmony with the body: self-regulation',
      'Harmony in the family',
      'Trust and respect in relationships',
      'Harmony in society',
      'Harmony in nature and existence',
      'Professional ethics: case study',
      'Holistic vision and personal action plan',
    ],
    marks: [82, 85, 80, 84, 79, 83, 0, 81, 86, 84],
    heldBack: [7],
  },
]

export type ExperimentStatus = 'marked' | 'pending' | 'upcoming'

export interface ExperimentRecord {
  no: number
  name: string
  completedOn: Date
  status: ExperimentStatus
  marks: number | null
  enteredOn: Date | null
  enteredBy: Staff | null
}

/** Each subject's experiments with their status as of today. */
export function experimentsFor(plan: SubjectPlan, today: Date = TODAY): ExperimentRecord[] {
  return plan.experiments.slice(0, EXPERIMENTS_PER_SUBJECT).map((name, i) => {
    const no = i + 1
    const completedOn = addDays(plan.firstSession, i * plan.intervalDays)
    const entryDate = addDays(completedOn, 2 + ((i * 3) % 6))
    const conducted = isOnOrBefore(completedOn, today)
    const entered = conducted && !plan.heldBack.includes(no) && isOnOrBefore(entryDate, today)
    const recorded = conducted ? getMarkEntry(STUDENT_BATCH, no, STUDENT_PROFILE.rollNo) : undefined
    if (recorded && plan.code === 'DBMS') {
      return {
        no,
        name,
        completedOn,
        status: 'marked' as ExperimentStatus,
        marks: recorded.marks,
        enteredOn: recorded.enteredOn,
        enteredBy: recorded.by,
      }
    }

    return {
      no,
      name,
      completedOn,
      status: !conducted ? 'upcoming' : entered ? 'marked' : 'pending',
      marks: entered ? plan.marks[i] : null,
      enteredOn: entered ? entryDate : null,
      enteredBy: entered ? plan.assistant : null,
    }
  })
}

export function summarise(records: ExperimentRecord[]) {
  const marked = records.filter((r) => r.status === 'marked')
  const pending = records.filter((r) => r.status === 'pending')
  const upcoming = records.filter((r) => r.status === 'upcoming')
  const average = marked.length ? marked.reduce((s, r) => s + (r.marks ?? 0), 0) / marked.length : null
  return { marked, pending, upcoming, average }
}
