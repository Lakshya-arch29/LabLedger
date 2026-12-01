import { SUBJECT_PLANS } from './experiments'
import { TODAY, addDays, daysAgo, formatDayMonth, formatWeekdayDate } from '../lib/dates'

export type SenderRole = 'Professor' | 'Lab Assistant' | 'HOD'

export interface Attachment {
  name: string
  size: string
  description: string
}

export interface PollOption {
  id: string
  label: string
  votes: number
}

export interface Poll {
  question: string
  options: PollOption[]
  closesAt: Date
}

export interface Notice {
  id: string
  sender: { name: string; initials: string; role: SenderRole; detail: string }
  audience: string
  sentAt: Date
  subject?: string
  title: string
  body: string
  attachments?: Attachment[]
  poll?: Poll
  initiallyRead: boolean
}

const dldca = SUBJECT_PLANS.find((p) => p.code === 'DLDCA')!
const dldcaExp10 = addDays(dldca.firstSession, 9 * dldca.intervalDays)

export const NOTICES: Notice[] = [
  {
    id: 'n-dbms-journals',
    sender: { name: 'Prof. A. Kulkarni', initials: 'AK', role: 'Professor', detail: 'DBMS' },
    audience: 'COMP-C3',
    sentAt: daysAgo(1, 16, 40),
    subject: 'DBMS',
    title: 'Get Experiments 6 and 8 certified this week',
    body: `Several of you still have Experiments 6 (Aggregate functions) and 8 (Triggers) uncertified, so marks can't be entered. Bring your journals to Systems Lab 3 on ${formatWeekdayDate(addDays(TODAY, 2))}, 2:00–4:00 PM. The checklist is attached.`,
    attachments: [{ name: 'DBMS_Journal_Checklist.pdf', size: '186 KB', description: 'DBMS journal certification checklist' }],
    initiallyRead: false,
  },
  {
    id: 'n-dldca-makeup',
    sender: { name: 'S. Patwardhan', initials: 'SP', role: 'Lab Assistant', detail: 'Systems Lab 2' },
    audience: 'COMP-C3',
    sentAt: daysAgo(2, 11, 15),
    subject: 'DLDCA',
    title: 'Make-up session for DLDCA Experiment 5',
    body: 'Students who missed Experiment 5 (Encoder and decoder circuits) can attend a make-up session. Vote for the slot that suits you; the most popular slot will be confirmed here.',
    poll: {
      question: 'Which slot works for the make-up session?',
      options: [
        { id: 'a', label: `${formatWeekdayDate(addDays(TODAY, 1))} · 2:00–4:00 PM`, votes: 7 },
        { id: 'b', label: `${formatWeekdayDate(addDays(TODAY, 2))} · 10:00 AM–12:00 PM`, votes: 12 },
        { id: 'c', label: `${formatWeekdayDate(addDays(TODAY, 3))} · 2:00–4:00 PM`, votes: 4 },
      ],
      closesAt: (() => {
        const d = addDays(TODAY, 1)
        d.setHours(18, 0, 0, 0)
        return d
      })(),
    },
    initiallyRead: false,
  },
  {
    id: 'n-hod-termwork',
    sender: { name: 'Dr. M. Nadkarni', initials: 'MN', role: 'HOD', detail: 'Computer Engineering' },
    audience: 'All Semester III batches',
    sentAt: daysAgo(3, 9, 30),
    title: `Term work submission begins ${formatDayMonth(addDays(TODAY, 14))}`,
    body: `Term work submission for Semester III begins on ${formatDayMonth(addDays(TODAY, 14))}. Check that every experiment shows marks in LabLedger and report any mismatch before ${formatDayMonth(addDays(TODAY, 10))}. Slots for each batch will be posted separately.`,
    initiallyRead: false,
  },
  {
    id: 'n-dldca-manual',
    sender: { name: 'Prof. R. Menon', initials: 'RM', role: 'Professor', detail: 'DLDCA' },
    audience: 'COMP-C3',
    sentAt: daysAgo(5, 18, 5),
    subject: 'DLDCA',
    title: 'Manual for Experiment 10: Restoring division',
    body: `Experiment 10 (Restoring division algorithm) is scheduled for ${formatWeekdayDate(dldcaExp10)} in Systems Lab 2. The manual is attached; complete the pre-lab questions in your journal before the session.`,
    attachments: [
      { name: 'DLDCA_Exp10_Restoring_Division.pdf', size: '304 KB', description: 'Experiment 10 manual: restoring division algorithm' },
      { name: 'DLDCA_Exp10_Prelab.pdf', size: '92 KB', description: 'Experiment 10 pre-lab questions' },
    ],
    initiallyRead: true,
  },
  {
    id: 'n-maths-revision',
    sender: { name: 'Prof. S. Rao', initials: 'SR', role: 'Professor', detail: 'Maths-III' },
    audience: 'COMP-C3',
    sentAt: daysAgo(9, 10, 0),
    subject: 'Maths-III',
    title: 'Revision topic for the last tutorial',
    body: "We have one tutorial left before term work. Choose the topic you'd like to revise.",
    poll: {
      question: 'Which topic should we revise?',
      options: [
        { id: 'a', label: 'Laplace transforms', votes: 9 },
        { id: 'b', label: 'Fourier series', votes: 14 },
        { id: 'c', label: 'Complex variables', votes: 6 },
      ],
      closesAt: daysAgo(7, 20, 0),
    },
    initiallyRead: true,
  },
  {
    id: 'n-lab-maintenance',
    sender: { name: 'K. More', initials: 'KM', role: 'Lab Assistant', detail: 'Programming Lab 1' },
    audience: 'COMP-C3',
    sentAt: daysAgo(10, 8, 45),
    title: `Programming Lab 1 closed on ${formatDayMonth(addDays(TODAY, 4))}`,
    body: `Programming Lab 1 is closed on ${formatDayMonth(addDays(TODAY, 4))} for maintenance. That day's DSUJ session moves to Programming Lab 2 at the same time.`,
    initiallyRead: true,
  },
]
