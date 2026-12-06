# LabLedger: Progress Summary

**Date:** Monday, 7 December 2026 (updated later the same day)

---

## 1. Stack and setup

| Item | Value |
|---|---|
| Framework | Spring Boot 3.2.0 (Spring MVC, Spring Data JPA) |
| Java | JDK 21 (switched from a newer JDK to fix the Lombok `TypeTag :: UNKNOWN` error) |
| ORM | Hibernate 6.3.1 |
| Database | PostgreSQL, database `LabLedger` |
| DB tool | DBeaver (installed, connected, tables visible in `public`) |
| Test tool | Postman |

---

## 2. What is implemented

### Database
- Tables exist in `public`: `users`, `batch`, `subject`, `student`, `lab_assistant`, `professor`, `lab`, `professor_lab`, `lab_session`, `attendance`, plus `experiment`, `marks`, `marks_audit_log` (seen in the DBeaver diagram).
- `role` and `status` stay as `VARCHAR` with `CHECK` constraints (Postgres enum types were dropped).
- The 12 batch rows are seeded (student creation finds its batch).

### Entities
- One entity per table, relationships written as `@ManyToOne(fetch = LAZY, optional = false)` only (no `@OneToMany` lists).
- Enums: `RoleEnum`, `AttendanceEnum`, stored with `@Enumerated(EnumType.STRING)`.
- `@PrePersist` sets `createdAt` / `markedAt`.
- The application starts and Hibernate accepts all entities.

### Create user: `POST /api/users` (working, returned 201 in Postman)
- Request: `{ "loginId": "STUDENT-001", "role": "STUDENT" }`
- HOD chooses `loginId` and `role`; the server sets `active = true` and `createdAt`.
- Initial password = login id (stored as-is in `password_hash`, no hashing for now).
- Duplicate login id is checked with `existsByLoginId`.
- The default-password flow follows the college practice: admin hands out a default password, the user changes it later.

### Security
- Spring Security's default lock caused the 401 responses; removed/disabled for development so endpoints are open.

### Create student: `POST /api/students` (working)
- Request: `{ "loginId": "STUDENT-001", "name": "Asha" }`
- Service looks up the account by login id, checks the role is `STUDENT`, checks no profile exists yet.
- Roll number = `count() + 1`; `BatchAllocator` maps the roll number to a batch name (50 per division A to D, 17 per batch, `COMP-A1` to `COMP-D3`).
- `student.user_id` and `student.batch_id` are filled by Hibernate from the loaded `users` and `batch` objects.
- Controller maps errors: 400 (bad account), 409 (profile already exists), 201 (created).

### Read students
- `GET /api/students` works and returns the list (uses a `JOIN FETCH` query to avoid N+1).
- `GET /api/students/{id}` returned 404 because no student had `id = 1`: the id is the table's primary key and does not have to start at 1 or match the roll number.
- **Decision:** look students up by **roll number** (unique, known to people); the id stays internal for foreign keys.
- Roll-number lookup code written, to be applied and tested:
  - `StudentRepository`: `findByRollNoWithDetails(@Param("rollNo") String rollNo)` with `JOIN FETCH`.
  - `StudentService`: `getStudentByRollNo(String rollNo)`, throws `NoSuchElementException` if missing.
  - `StudentController`: `@GetMapping("/{rollNo}")` returning 200 or 404 (use `/roll/{rollNo}` if the id endpoint is kept too).

### Seed data
- 12 batches: `COMP-A1`, `COMP-A2`, `COMP-A3`, then B, C and D the same way (done).
- 5 subjects: `MATHS3`, `DLDCA`, `DBMS`, `UHV2`, `DSUJ` (SQL provided, verify rows in DBeaver).

---

## 3. Bugs found and fixed today

| Bug | Cause | Fix |
|---|---|---|
| `Attendance` failed with "unbound type" | `<AttendanceStatus, Student>` generics added to the class declaration | Remove the generics |
| Wrong imports | IntelliJ auto-imported `org.apache.catalina.User` and `javax.management.relation.Role` | Delete the imports; use own entity and enum |
| `student` field type was lowercase | Field type must match the class name | `private Student student;` |
| 401 on every request | Spring Security default lock | Removed or opened security for development |
| `StudentService` not working | Missing `@Service`, `batchRepository` never assigned, stray local variable, misplaced bracket | Corrected service with all four repositories injected via the constructor |
| Repository methods in the wrong file | `findByLoginId` and `findByName` were put in `StudentRepository` | One method per matching repository (`UserRespository`, `BatchRepository`) |
| `batchName` returned null | `setBatchName(String batch)` assigned the field to itself | Parameter renamed to `batchName`, `this.batchName = batchName` |

---

## 4. Key concepts covered

- Servlet vs DispatcherServlet, HandlerMapping, `@RequestBody` and Jackson.
- JPA vs Hibernate vs Spring Data JPA; when relationship annotations matter.
- JPA entities for writes, DTO/records with `JdbcTemplate` for report queries.
- DTOs: request/response/entity separation, why DTO types can differ from entity types.
- `@PrePersist`, `GenerationType.IDENTITY`, `optional = false`.
- Roll number vs primary key id: use the roll number for lookups people make, keep the id for joins.
- Flyway migrations only move forward; reset the local DB or add a new migration to undo.

---

## 5. Known issues to fix

| Issue | Fix |
|---|---|
| Create-user response returns the field `passwordHash` | Rename to `temporaryPassword`, return only on create |
| Duplicate login id returns 404 | Return 409 Conflict with a clear message |
| Class and repository names: `users`, `student`, `batch`, `subject`, `UserRespository` | Rename (Shift+F6) to `User`, `Student`, `Batch`, `Subject`, `UserRepository` |
| Student response has no `id` | Add `id` to `CreateStudentResponseDto` if the frontend needs it |
| `schema_migrations` table in the DB (not a Flyway table) | Confirm which tool creates/changes the schema |
| "Batch missing" and "profile exists" both use `IllegalStateException` | Separate exception classes later |

---

## 6. What remains

### Next steps (small)
- [ ] Apply and test `GET /api/students/{rollNo}`.
- [ ] Verify the 5 subject rows exist.
- [ ] Apply the fixes in section 5.
- [ ] Add `@Valid` with `@NotBlank` / `@NotNull` on request DTOs.
- [ ] One `@RestControllerAdvice` for error handling instead of try/catch in controllers.

### Core features
- [ ] Seed the first HOD account.
- [ ] Professor and lab assistant profile endpoints (same pattern as student).
- [ ] Labs, `professor_lab` assignments, `lab_session` creation (service checks overlapping sessions for a lab).
- [ ] Attendance marking (one row per student per session, ABSENT stored explicitly).
- [ ] Experiments, marks entry, and `marks_audit_log` (consider a trigger so the audit row is guaranteed and the table is append-only).

### Authentication and security
- [ ] Login with `login_id` and password.
- [ ] `must_change_password` column and a change-password endpoint.
- [ ] Hash passwords (BCrypt) from the change-password step onward.
- [ ] Re-add Spring Security with role-based rules (HOD-only user creation, etc.).

### Learning queue
- [ ] Finish Spring MVC, then DTOs and validation.
- [ ] Transactions (video #33) before building marks and audit log.
- [ ] Lazy loading and N+1 (video #31) before large list screens.

### Frontend
- [ ] React PWA screens after the first backend slice (accounts, students, attendance) is stable.
