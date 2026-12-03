# LabLedger
<p align="center">
  <img src="docs/LabLedger.png" alt="LabLedger Logo" width="200">
</p>

<h1 align="center">LabLedger</h1>

<p align="center">
  A tamper-proof digital record of lab attendance, experiments, and marks for college practicals.
</p>



A tamper-proof digital record of lab attendance, experiments, and marks for college practicals.

LabLedger is a web app (phone and desktop) that replaces paper registers, scattered Excel sheets, and WhatsApp groups for college lab practicals. It does two jobs, in two separate modes: it keeps a trustworthy record of the whole lab semester (**Mode 1**), and it keeps term work submission day organised (**Mode 2**).

**Status:** Planning and design phase. React Frontend, database are done and backend integration is next  . Mode 1 is the target for version 1. Mode 2 is designed here but is built only after Mode 1 is stable and piloted.

---
## Preview  intial design here :
![admin-page.png](docs/ScreenShots/admin-page.png.png)
![lab-assistant.png](docs/ScreenShots/lab-assistant.png.png)
![professor-page.png](docs/ScreenShots/professor-page.png.png)
![sing-in.png](docs/ScreenShots/sing-in.png.png)
## The issue

Lab practicals run on paper and chat apps, and this causes two different kinds of trouble.

**1. The records are unreliable (all semester)**
- Marks live on paper or in Excel sheets on individual computers.
- Shared sheets let anyone edit anyone's marks, with no trace of who changed what.
- Teachers lose track of which experiments were actually conducted and which are remaining.
- Manuals are scattered across random Google Classroom links and WhatsApp groups.
- Students have no easy way to cross-check the marks recorded against them.

**2. Submission day is chaotic (a few days per term)**
- Teachers are spread across labs and time slots, and students do not know where their teacher is, or when.
- Plans change on the day (late, moved, cancelled) and the news does not reach the right students.
- Announcements go to everyone, so each student has to work out which ones are for their batch.
- Students do not know which experiments they still owe, so they arrive unprepared.
- Crowds form with no clear order.

## How LabLedger solves it

LabLedger replaces the scattered tools with **one secure system** built on four principles:

- **One source of truth.** Attendance, experiments, marks, manuals, and notices live in one place.
- **Strict roles.** Admin/HOD, lab assistant, teacher, and student each see and do only what their role allows, and the backend enforces it.
- **Nothing changes silently.** Every change to marks (and later, to submission slots) is recorded in an append-only audit trail: who, when, old value, new value.
- **The right information reaches the right batch.** Notices, manuals, and submission slots are targeted at specific batches, so students see only what concerns them.

## How the two modes do it

### Mode 1 fixes the records problem

Mode 1 runs every lab week. The assistant takes attendance and records which experiment was actually conducted. Marks are entered with a full audit log. Teachers see a live "done vs remaining" dashboard. Students can view their own attendance and marks and report a mismatch. Manuals and notices are delivered only to the right batch.

### Mode 2 fixes submission day

Mode 2 turns the announcement teachers already have to make (where, when, which batch) into a **submission slot**. Only the targeted batch sees the slot and is notified, and delays or moves are one tap. Each student also sees which experiments they still owe. Teachers who agree can switch on a queue for their slot.

### How they work together

Mode 1 comes first and is used every week. Mode 2 builds on its data (batches, labs, staff assignments, and each student's pending experiments), so submission day starts from accurate records. Mode 2 only adds new tables and never changes how Mode 1 works.

| Issue | Solved by | How |
|---|---|---|
| Marks can be edited without a trace | Mode 1 | Role-scoped entry plus an append-only audit log |
| Nobody knows which experiments were done | Mode 1 | The assistant picks the experiment from the teacher's plan at each session |
| Students cannot check their marks | Mode 1 | Read-only student view with "Report mismatch" |
| Manuals and notices are scattered | Mode 1 | Batch-scoped manuals and one notice feed |
| Students do not know where their teacher is | Mode 2 | Submission slots visible to the targeted batch |
| Changes on the day do not reach students | Mode 2 | One-tap status updates with batch-only notifications |
| Students arrive without knowing what they owe | Mode 2 | Slot card with pending experiments from Mode 1 data |
| Crowds with no order | Mode 2 | Optional per-slot queue, only if the teacher agrees |

## The two modes at a glance

| | Mode 1: Regular weeks | Mode 2: Term work submission day |
|---|---|---|
| **When it is used** | Every lab session, all semester | The submission day (a few days per term) |
| **Question it answers** | What happened in the lab, and what are my marks? | Where is my teacher, when, and who is next for my batch? |
| **Core objects** | Sessions, attendance, marks, plans, manuals | Submission slots, status updates, notifications, optional queue |
| **Ships** | Version 1 | After the Mode 1 pilot |

---

# Mode 1: Regular weeks

## The problem

During a typical semester, and especially at submission time:

- Marks live on paper or in Excel sheets on individual computers.
- Shared sheets let anyone edit anyone's marks, with no trace of who changed what.
- Teachers lose track of which experiments were actually conducted and which are remaining.
- Manuals are scattered across random Google Classroom links and WhatsApp groups.
- Students have no easy way to cross-check the marks recorded against them.

## The idea

One system, four roles, strict permissions, and a full audit trail.

| Role | Can do | Cannot do |
|---|---|---|
| **Admin / HOD** | Create batches, import students from Excel, issue credentials, assign staff to batches, post notices to everyone | Edit marks silently (all changes are logged) |
| **Lab Assistant** | Take attendance, record the experiment conducted each session, enter marks out of 100 for their assigned batches | Touch batches they are not assigned to; delete audit history |
| **Teacher** | Set the weekly experiment plan, upload manuals, view progress, attendance and marks status, export to Excel, post notices | Edit marks or attendance |
| **Student** | View own attendance and marks (read-only), download manuals, read notices, flag a mismatch | Edit anything |

## Features

### Attendance and session record
- The assistant takes attendance per lab session.
- In the same step, the assistant picks which experiment was conducted from the teacher's plan. The teacher's "done vs remaining" view therefore fills itself in.

### Marks
- The assistant enters each student's marks (out of 100) for each experiment, as certified by the teacher in the journal.
- Every create or change is written to an append-only audit log: who, when, old value, new value.
- Students can view their marks and use **Report mismatch** if something looks wrong.

### Teacher dashboard
- Per batch: experiments done and remaining, attendance percentage, and which students' marks are up to date or pending.
- Weekly plan editor (teachers only, fully flexible).
- Read-only data with Excel export.

### Manuals
- Teachers upload experiment PDFs against a subject and experiment.
- Only students of the relevant batch can view or download them. No public links.

### Notices
- Posted by the admin/HOD, teachers, or assistants.
- Targeted at everyone, a department, or specific batches.
- Staff can only target batches they are assigned to; the HOD can target everyone.
- Students see one feed with an unread badge.

### Admin
- Bulk import students from Excel.
- Create batches (e.g. COMP-C3), assign assistants and teachers.
- Issue credentials and reset passwords.

---

# Mode 2: Term work submission day

> **Status:** Design only. Mode 2 starts after Mode 1 is stable and has been piloted with a real batch.

## The problem

On submission day, many teachers are spread across many labs and time slots, and students from many batches need to find the right teacher at the right time. Typical problems (to be confirmed in the Month 1 interviews):

- Students do not know where their teacher is, or when, unless someone forwards a message.
- Plans change on the day (a teacher is late, moves to another lab, or cancels) and the news does not reach the right students.
- Announcements reach everyone, so each student has to sort out which ones are for their batch.
- Students do not know which experiments they still owe, so they arrive unprepared.
- Crowds form with no clear order.

## The idea

On submission day, teachers already have to announce where they will be, at what time, and for which batch. Mode 2 turns that announcement into a **submission slot** that only the targeted batch can see, and notifies those students whenever it is posted or changed.

> Example: **Teacher X, Lab 2, 10:00 to 12:00, batch C3.** Only C3 students see this slot and receive the notification. Other batches never see it.

## Who can do what (Mode 2)

| Role | Sees | Can do |
|---|---|---|
| **Student** | Only slots for their own batch | Read-only; receive notifications; see their own pending experiments next to the slot; join the queue if the slot has one |
| **Teacher** | Their own slots, plus slots for batches they are assigned to | Create and edit their own slots; update status; turn the optional queue on or off for a slot |
| **Lab Assistant** | Slots for their assigned batches | Mark a slot Active, Delayed, or Moved; run the queue ("call next") when it is enabled |
| **Admin / HOD** | All slots | Create, correct, or cancel any slot; view the full day |

All visibility rules are enforced in the backend, not only hidden in the UI.

## Features

### Submission slots
- A slot holds: teacher, lab, subject, batch, start and end time, status, and an optional note.
- If one teacher covers several batches in the same period, one slot row is stored per batch, so scoping stays a simple "student's batch equals slot's batch" check.

### Batch-scoped visibility
- Students see only the slots of their own batch.
- A student of one batch can never read, or be notified about, another batch's slot.

### One-tap status updates
- Teachers and assistants can mark a slot **Delayed** ("running 20 minutes late"), **Moved** ("now in Lab 4"), **Cancelled**, **Active**, or **Done**.
- Every slot shows when it was last updated, so stale information is obvious.

### Notifications (targeted at the slot's batch only)
- A new slot is posted.
- A slot's lab or time changes.
- A slot is delayed, moved, or cancelled.
- A reminder shortly before a slot starts.
- If the queue is on: "you're next".

Delivery starts with the in-app notice feed and unread badge. Web push through the PWA comes after that.

### Personal slot card
- Each student sees their slot together with their own **pending experiments**, taken from Mode 1 data (planned experiments minus those with marks entered).
- Example: *Teacher X, Lab 2, 10:00 to 12:00. You still owe: Experiment 4, Experiment 5.*
- This is a database query with simple rules. It does not need AI.

### Day overview for staff
- The HOD and teachers can see all slots for the day, by lab or by teacher, to spot clashes and gaps.

### Optional queue (per slot, only if the teacher agrees)
- A slot has a `queue_enabled` flag. With it off, the slot works fully without any queue.
- With it on, students check in, receive a token number, and see their live position.
- The lab assistant taps "call next". A student who is not present within a few minutes of being called moves back in the line.
- The teacher's only screen is the current student, their pending experiments, and a marks box. Marks entered here go through the normal Mode 1 marks flow and audit log.

## Slot lifecycle

```mermaid
stateDiagram-v2
    [*] --> Planned: Teacher posts slot
    Planned --> Active: Teacher or assistant starts
    Planned --> Delayed: Running late
    Planned --> Moved: Lab changed
    Planned --> Cancelled
    Delayed --> Active
    Moved --> Active
    Active --> Done
    Active --> Cancelled
    Done --> [*]
    Cancelled --> [*]
```

Every status, lab, or time change notifies the slot's batch and is recorded in the change history.

## Design rules

- **Use plans teachers already have to make.** Posting a slot restates the announcement they already owe; later changes are one tap.
- **Be honest about freshness.** "Last updated" is always visible.
- **Rely on people who are in the lab.** Assistants can update status, so the board does not depend on one teacher remembering.
- **The queue is opt-in.** Slots and notifications must be valuable without it.
- **Backend is the gatekeeper.** Batch scoping is checked in the service layer on every read and write.

## What Mode 2 reuses from Mode 1

Batches, labs, subjects, staff-to-batch assignments, the notices feed, the experiment plan and marks (for the pending list), and the append-only audit pattern. Mode 2 adds new tables and never changes Mode 1 tables.

## Mode 2 data model (additions)

```
SubmissionSlot (teacher, lab, subject, batch, starts_at, ends_at,
                status: PLANNED / ACTIVE / DELAYED / MOVED / CANCELLED / DONE,
                note, queue_enabled, created_by, updated_at)
SlotChange     (slot, changed_by, old_value, new_value, changed_at)   // append-only, same pattern as MarkAudit
Notification   (user, type, slot, created_at, read_at)
QueueEntry     (slot, student, token_no,
                status: WAITING / CALLED / DONE / SKIPPED, joined_at)  // only used when queue_enabled
```

## Mode 2 permission tests

- A student of batch C4 cannot read, or receive notifications for, a batch C3 slot.
- A teacher cannot post a slot for a batch they are not assigned to.
- A student cannot create or change any slot or status.
- An assistant cannot change slots of batches they are not assigned to.
- A student cannot join the queue of a slot that is not for their batch.
- Every slot change produces a `SlotChange` record and a notification to the right batch only.

## Mode 2 build plan (after the Mode 1 pilot)

| Phase | Focus |
|---|---|
| 0 | Observe one real submission day by hand: where teachers actually were, how long students waited, what went wrong. Use this to confirm the problem list above. |
| 1 | Slots, batch-scoped visibility, in-app notifications |
| 2 | One-tap status updates, change history, reminders, web push |
| 3 | Personal slot card with pending experiments |
| 4 | Optional queue, built only with the teachers who agree to use it |

**Success measure:** one real batch uses Mode 2 for one real submission day, with measured results such as waiting time and missed submissions compared with the previous term.

---

# Shared foundation

## Roadmap

| Phase | Scope |
|---|---|
| **Mode 1** | Attendance, session records, marks, plans, manuals, notices, dashboards, exports |
| **Mode 2** | Submission slots, batch-scoped notifications, status updates, personal pending card, optional queue (see above) |
| **Later** | Analytics, semester rollover, lecture timetables (out of scope for now) |

The Mode 1 data model stores teachers, labs, batches, and subjects properly so Mode 2 can be added without a rewrite.

## Tech stack

| Layer | Choice |
|---|---|
| Backend | Spring Boot 3, Java 21, Spring Web, Spring Data JPA, Spring Security, Bean Validation |
| Database | PostgreSQL with Flyway migrations |
| Auth | BCrypt passwords, forced change on first login, session or JWT in an httpOnly cookie |
| Authorization | Roles via `@PreAuthorize`, plus batch-scoping checks in the service layer |
| Audit | Append-only `mark_audit` table (or Hibernate Envers); Mode 2 adds `slot_change` in the same style |
| Excel | Apache POI |
| API docs | springdoc-openapi (the spec drives frontend generation) |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query |
| Installable app | PWA via vite-plugin-pwa (Android, iOS, desktop) |
| Live updates (Mode 2) | Start with polling every 10 to 15 seconds; web push through the PWA for notifications |
| Files | Local disk or S3-compatible storage, served through an authorised controller |
| Deployment | Docker Compose: Spring app, Postgres, Caddy (automatic HTTPS), daily `pg_dump` backups |

## Security principles (both modes)

- **The backend is the only gatekeeper.** Hiding a button in the UI protects nothing. Every permission check lives in Spring.
- **Students are read-only on all academic data.**
- **Staff are scoped to their assigned batches.** An assistant for COMP-C3 cannot write marks, or change slots, for any other batch.
- **Audit logs are append-only.** No update or delete path exists, even for admins.
- **No default passwords survive first login.**
- **Files are never public.** Every download checks batch membership.
- **Permission rules are covered by integration tests** (e.g. "assistant A cannot write to batch B", "student cannot read another student's marks").

## Planned data model (Mode 1)

Core entities (to be finalised in the schema design phase):

```
Department ──< Batch >── Student
Department ──< Subject ──< Experiment
Staff (teacher / assistant) ──< BatchAssignment >── Batch, Subject
WeeklyPlan (batch, subject, experiment, week)
LabSession (batch, subject, experiment actually done, date, conducted_by)
Attendance (session, student, present/absent)
Mark (student, experiment, marks_out_of_100, entered_by)
MarkAudit (mark, old_value, new_value, changed_by, changed_at, reason)   // append-only
MismatchReport (mark, student, note, status)
Manual (experiment, file, uploaded_by)
Notice (author, audience, title, body, attachment, created_at)
NoticeTarget (notice, department or batch)
Lab (name, location)   // foundation for Mode 2
```

Mode 2 tables are listed in the Mode 2 section above.

## Proposed project structure

```
lab-ledger/
├── backend/            # Spring Boot application
│   ├── src/main/java/...
│   ├── src/main/resources/db/migration/   # Flyway SQL migrations
│   └── src/test/java/...                  # includes permission tests
├── frontend/           # React + Vite PWA
├── deploy/             # docker-compose.yml, Caddyfile, backup scripts
├── docs/               # schema diagrams, API notes, decisions
└── README.md
```

## Getting started

Setup commands will be added once the backend skeleton exists. Planned prerequisites:

- Java 21
- Node.js 20+
- PostgreSQL 16 (or Docker)
- Docker and Docker Compose (for deployment)

## Build plan (Mode 1)

| Month | Focus |
|---|---|
| 1 | Interviews with teachers, assistants, and students; real data collection; schema design; scope freeze |
| 2 | Auth and roles, admin tools and Excel import, assistant flow (attendance, session, marks, audit log) |
| 3 | Teacher dashboard, student portal, manuals, notices, Excel export, PWA |
| 4 | Pilot with one real class or lab, fixes, HOD presentation with measured results |

**First milestone:** one vertical slice, where an assistant takes attendance and the student sees it, proving the whole stack end to end.

Mode 2 starts after this pilot (see the Mode 2 build plan).

## Contributing

- Branch from `main`, open a pull request for every change.
- Any code touching auth, marks, audit, slots, or file access must be reviewed by a second person.
- Schema changes go through Flyway migrations only. Never edit the database by hand.

## License

To be decided.
