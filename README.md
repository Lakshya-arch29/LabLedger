# LabLedger

**A tamper-proof digital record of lab attendance, experiments, and marks for college practicals.**

LabLedger replaces paper registers, scattered Excel sheets, and WhatsApp groups with one secure web app that works on phones and desktops. Lab assistants record attendance and marks, teachers plan and monitor progress, students verify their own records, and the admin/HOD keeps everything organised.

> **Status:** Planning and design phase. Nothing below is built yet; this README describes the target for version 1.

---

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

---

## Features (Mode 1: regular weeks)

### Attendance and session record
- The assistant takes attendance per lab session.
- In the same step, the assistant picks which experiment was conducted from the teacher's plan. The teacher's "done vs remaining" view therefore fills itself in.

### Marks
- The assistant enters each student's marks (out of 100) for each experiment, as certified by the teacher in the journal.
- Every create or change is written to an **append-only audit log**: who, when, old value, new value.
- Students can view their marks and use **Report mismatch** if something looks wrong.

### Teacher dashboard
- Per batch: experiments done and remaining, attendance percentage, and which students' marks are up to date or pending.
- Weekly plan editor (teachers only, fully flexible).
- Read-only data with **Excel export**.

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
- Create batches (e.g. `COMP-C3`), assign assistants and teachers.
- Issue credentials and reset passwords.

---

## Roadmap

| Phase | Scope |
|---|---|
| **Mode 1** | Everything above: attendance, session records, marks, plans, manuals, notices, dashboards, exports |
| **Mode 2: Submission period** | Campus-wide "where is the teacher and who is next". Teacher location per lab, queues across batches, tokens, live status. Designed after Mode 1 ships |
| **Later** | Push notifications, analytics, semester rollover, lecture timetables (out of scope for now) |

The Mode 1 data model stores teachers, labs, batches, and subjects properly so Mode 2 can be added without a rewrite.

---

## Tech stack

| Layer | Choice |
|---|---|
| Backend | Spring Boot 3, Java 21, Spring Web, Spring Data JPA, Spring Security, Bean Validation |
| Database | PostgreSQL with Flyway migrations |
| Auth | BCrypt passwords, forced change on first login, session or JWT in an httpOnly cookie |
| Authorization | Roles via `@PreAuthorize`, plus batch-scoping checks in the service layer |
| Audit | Append-only `mark_audit` table (or Hibernate Envers) |
| Excel | Apache POI |
| API docs | springdoc-openapi (the spec drives frontend generation) |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query |
| Installable app | PWA via `vite-plugin-pwa` (Android, iOS, desktop) |
| Files | Local disk or S3-compatible storage, served through an authorised controller |
| Deployment | Docker Compose: Spring app, Postgres, Caddy (automatic HTTPS), daily `pg_dump` backups |

---

## Security principles

1. **The backend is the only gatekeeper.** Hiding a button in the UI protects nothing. Every permission check lives in Spring.
2. **Students are read-only** on all academic data.
3. **Staff are scoped to their assigned batches.** An assistant for `COMP-C3` cannot write marks for any other batch.
4. **Audit log is append-only.** No update or delete path exists, even for admins.
5. **No default passwords survive first login.**
6. **Files are never public.** Every download checks batch membership.
7. **Permission rules are covered by integration tests** (e.g. "assistant A cannot write to batch B", "student cannot read another student's marks").

---

## Planned data model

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
Lab (name, location)   // used by Mode 2
```

---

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

---

## Getting started

> Setup commands will be added once the backend skeleton exists. Planned prerequisites:

- Java 21
- Node.js 20+
- PostgreSQL 16 (or Docker)
- Docker and Docker Compose (for deployment)

---

## Build plan

| Month | Focus |
|---|---|
| **1** | Interviews with teachers, assistants, and students; real data collection; schema design; scope freeze |
| **2** | Auth and roles, admin tools and Excel import, assistant flow (attendance, session, marks, audit log) |
| **3** | Teacher dashboard, student portal, manuals, notices, Excel export, PWA |
| **4** | Pilot with one real class or lab, fixes, HOD presentation with measured results |

First milestone: one **vertical slice**, where an assistant takes attendance and the student sees it, proving the whole stack end to end.

---

## Contributing

- Branch from `main`, open a pull request for every change.
- Any code touching auth, marks, audit, or file access must be reviewed by a second person.
- Schema changes go through Flyway migrations only. Never edit the database by hand.

---

## License

To be decided (the college may own the code and data; confirm before open-sourcing).
