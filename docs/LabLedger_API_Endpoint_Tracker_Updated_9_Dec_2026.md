# LabLedger API Endpoint Tracker

## 1. Auth

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| POST | `/api/auth/login` | All | Log in with username and password; returns stateless JWT | Implemented | 16 Dec 2026 |
| POST | `/api/auth/change-password` | All | Replace the current or default password | Implemented | 16 Dec 2026 |
| GET | `/api/auth/me` | All | Get the current account and linked profile (`rollNo`/`batchName`, `facultyId`, `staffId`) | Implemented | 16 Dec 2026 |

## 2. Accounts and profiles

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| POST | `/api/users` | HOD | Create an account (login ID and role) | Implemented | 6 Dec 2026 |
| GET | `/api/users` | HOD | List accounts | Implemented | 7 Dec 2026 |
| PATCH | `/api/users/{id}/active` | HOD | Deactivate or reactivate an account | Implemented | 7 Dec 2026 |
| POST | `/api/users/{id}/reset-password` | HOD | Set the default password again | Implemented | 7 Dec 2026 |
| POST | `/api/students` | HOD | Create a student profile | Implemented | 6 Dec 2026 |
| GET | `/api/students` | HOD, Professor | List students (optional `?batch=COMP-A1`) | Implemented | 6 Dec 2026 |
| GET | `/api/students/{rollNo}` | HOD, Professor, Student (own) | Get one student | Implemented | 7 Dec 2026 |
| POST | `/api/professors` | HOD | Create a professor profile | Implemented | 7 Dec 2026 |
| GET | `/api/professors` | HOD | List professors | Implemented | 8 Dec 2026 |
| POST | `/api/lab-assistants` | HOD | Create a lab-assistant profile | Implemented | 8 Dec 2026 |
| GET | `/api/lab-assistants` | HOD | List lab assistants | Implemented | 8 Dec 2026 |

## 3. Batches and subjects

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| GET | `/api/batches` | All staff | List batches | Implemented | 9 Dec 2026 |
| GET | `/api/batches/{id}/students` | HOD, Professor, Assistant | Get a batch's roster | Implemented | 9 Dec 2026 |
| GET | `/api/subjects` | All | List subjects | Implemented | 9 Dec 2026 |
| POST | `/api/subjects` | HOD | Add a subject | Implemented | 9 Dec 2026 |

## 4. Labs

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| POST | `/api/labs` | HOD | Create a lab with its one assistant | Implemented | 9 Dec 2026 |
| GET | `/api/labs` | HOD, Professor, Assistant (assigned only) | List labs | Implemented | 9 Dec 2026 |
| GET | `/api/labs/{id}` | HOD, Professor, Assistant | View one lab | Implemented | 9 Dec 2026 |
| PUT | `/api/labs/{id}/assistant` | HOD | Change the lab's assistant | Implemented | 10 Dec 2026 |
| POST | `/api/labs/{id}/professors` | HOD | Assign a professor (creates `professor_lab`) | Implemented | 10 Dec 2026 |
| DELETE | `/api/labs/{id}/professors/{professorId}` | HOD | Remove a professor assignment | Implemented | 10 Dec 2026 |
| GET | `/api/labs/{id}/professors` | HOD, Professor, Assistant (assigned lab only) | List professors assigned to a lab | Implemented | 10 Dec 2026 |

## 5. Lab sessions

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| POST | `/api/sessions` | HOD | Create a session; service checks for overlapping sessions in the lab | Implemented | 12 Dec 2026 |
| GET | `/api/sessions` | HOD (all), Professor (own assigned), Assistant (assigned labs) | List/filter sessions with `?labId=&batchId=&date=` | Implemented | 12 Dec 2026 |
| GET | `/api/sessions/{id}` | HOD, Professor (own assigned), Assistant (assigned lab) | Get one session | Implemented | 12 Dec 2026 |
| PUT | `/api/sessions/{id}` | HOD | Update a session (before attendance exists) | Implemented | 12 Dec 2026 |
| DELETE | `/api/sessions/{id}` | HOD | Delete a session (before attendance exists) | Implemented | 12 Dec 2026 |
| GET | `/api/students/{rollNo}/sessions` | Student (own), HOD, Professor (own assigned), Assistant (assigned labs) | Get a student's sessions through their batch | Implemented | 12 Dec 2026 |

## 6. Attendance

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| GET | `/api/sessions/{id}/roster` | Assistant (assigned lab) | Get the session batch's students and session details for attendance marking | Implemented | 13 Dec 2026 |
| POST | `/api/sessions/{id}/attendance` | Assistant (assigned lab, own `staffId`) | Submit the full attendance list at once (all roster students required) | Implemented | 13 Dec 2026 |
| PUT | `/api/sessions/{id}/attendance` | Assistant (assigned lab, own `staffId`) | Update marked attendance records for a session | Implemented | 13 Dec 2026 |
| GET | `/api/sessions/{id}/attendance` | HOD, Professor (own assigned), Assistant (assigned lab) | Get attendance for one session | Implemented | 13 Dec 2026 |
| GET | `/api/students/{rollNo}/attendance` | Student (own), Staff | Get a student's attendance with per-subject percentages (optional `?subjectName=`) | Implemented | 13 Dec 2026 |
| GET | `/api/batches/{id}/attendance?subjectId=&subjectName=` | HOD, Professor | Get a batch attendance summary | Implemented | 13 Dec 2026 |

## 7. Experiments

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| POST | `/api/subjects/{subjectName}/experiments` | HOD (or Professor) | Add an experiment with `exp_no`, title, and `max_marks` (resolves subject by name with code fallback) | Implemented | 12 Dec 2026 |
| GET | `/api/subjects/{subjectName}/experiments` | All | List a subject's experiments (resolves subject by name with code fallback) | Implemented | 12 Dec 2026 |
| PUT | `/api/experiments/{id}` | HOD (or Professor) | Edit an experiment (before marks exist) | Implemented | 12 Dec 2026 |

## 8. Marks and audit log

| Method | Endpoint | Who | Purpose | Status | Implemented |
|---|---|---|---|---|---|
| PUT | `/api/experiments/{id}/marks/{rollNo}` | Assistant only (own `staffId`) | Enter or change one student's marks (writes the audit row) | Implemented | 13 Dec 2026 |
| POST | `/api/experiments/{id}/marks` | Assistant only (own `staffId`) | Initial bulk marks entry for a batch (rejects existing marks) | Implemented | 13 Dec 2026 |
| GET | `/api/students/{rollNo}/marks` | Student (own), Staff | Get all marks for a student (optional `?subjectName=`) | Implemented | 13 Dec 2026 |
| GET | `/api/experiments/{id}/marks?batchId=&batchName=` | Staff | Get marks for one experiment across a batch (includes ungraded students) | Implemented | 13 Dec 2026 |
| GET | `/api/marks/{id}/history` | HOD, Professor | Get the audit trail for one mark | Implemented | 13 Dec 2026 |
| GET | `/api/students/{rollNo}/experiments/remaining` | Student (own), Staff | List experiments with no marks yet (optional `?subjectName=`) | Implemented | 13 Dec 2026 |

---

## Progress log

| Date | Completed work |
|---|---|
| 6 Dec 2026 | `POST /api/users`, `POST /api/students`, and `GET /api/students` |
| 7 Dec 2026 | `GET /api/users`, `PATCH /api/users/{id}/active`, `POST /api/users/{id}/reset-password`, `GET /api/students/{rollNo}`, and `POST /api/professors` |
| 8 Dec 2026 | `GET /api/professors`, `POST /api/lab-assistants`, and `GET /api/lab-assistants` |
| 9 Dec 2026 | All batches and subjects endpoints; first three lab endpoints (`POST /api/labs`, `GET /api/labs`, and `GET /api/labs/{id}`) |
| 10 Dec 2026 | Remaining Section 4 lab endpoints (`PUT /api/labs/{id}/assistant`, `POST /api/labs/{id}/professors`, `DELETE /api/labs/{id}/professors/{professorId}`, and `GET /api/labs/{id}/professors`) |
| 12 Dec 2026 | All Section 5 lab session endpoints (`POST /api/sessions`, `GET /api/sessions`, `GET /api/sessions/{id}`, `PUT /api/sessions/{id}`, `DELETE /api/sessions/{id}`, `GET /api/students/{rollNo}/sessions`) and all Section 7 experiment endpoints (`POST /api/subjects/{subjectName}/experiments`, `GET /api/subjects/{subjectName}/experiments`, `PUT /api/experiments/{id}`) |
| 13 Dec 2026 | All Section 8 marks and audit log endpoints (`PUT /api/experiments/{id}/marks/{rollNo}`, `POST /api/experiments/{id}/marks`, `GET /api/students/{rollNo}/marks`, `GET /api/experiments/{id}/marks`, `GET /api/marks/{id}/history`, `GET /api/students/{rollNo}/experiments/remaining`), all Section 6 attendance endpoints (`GET /api/sessions/{id}/roster`, `POST /api/sessions/{id}/attendance`, `PUT /api/sessions/{id}/attendance`, `GET /api/sessions/{id}/attendance`, `GET /api/students/{rollNo}/attendance`, `GET /api/batches/{id}/attendance`), and local zero-login frontend workbench integration |
| 16 Dec 2026 | Stateless JWT auth (`POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password`), `users.username` alignment, role & ownership `@PreAuthorize` enforcement (`AuthorizationService`, student self-only `403`, assistant assigned-lab/staffId scoping, professor assigned-session scoping, HOD-only session writes), and live JWT-authenticated frontend role dashboards (`HodPage`, `ProfessorPage`, `LabAssistantPage`, `StudentPage`) |

## Before considering an endpoint complete

- [x] Controller route and HTTP method are implemented.
- [x] Service-layer logic is implemented.
- [x] Repository/database interaction works.
- [x] Request and response DTOs are appropriate.
- [x] Validation and error handling are covered.
- [x] Authorization matches the **Who** column.
- [ ] Endpoint has been tested in Postman with success and failure cases.
