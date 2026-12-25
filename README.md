<p align="center">
  <img src="docs/LabLedger.png" alt="LabLedger Logo" width="180">
</p>

<h1 align="center">LabLedger</h1>

<p align="center">
  A tamper-proof digital record of college lab attendance, experiments, and marks.
</p>

<p align="center">
  <a href="https://labledger-one.vercel.app"><strong>Live Demo</strong></a> ·
  <a href="docs/LabLedger_API_Endpoint_Tracker_Updated_9_Dec_2026.md"><strong>API Tracker</strong></a>
</p>

---

LabLedger is a web application (desktop and mobile) that replaces paper registers, scattered spreadsheets, and ad-hoc chat threads for college lab practicals. It provides one source of truth across four strictly enforced roles—**HOD**, **Lab Assistant**, **Professor**, and **Student**—with optimistic locking, future-session edit locks, and an append-only audit trail for every marks change.

**Status:** Deployed and live.
- **Frontend:** `https://labledger-one.vercel.app` (Vercel)
- **Backend:** Spring Boot 3.2 REST API (Render, Docker)
- **Database:** PostgreSQL (Supabase)

> **Note:** The backend runs on Render's free tier, which sleeps after ~15 minutes of inactivity. The first request after idle time may take **45–60 seconds** to wake up.

---

## Try It Live (Demo Accounts)

Select the matching role on the [Sign-In page](https://labledger-one.vercel.app) and enter these credentials:

| Role | Username | Password |
|---|---|---|
| **Lab Assistant** | `Assistant-02` | `Assistant-02` |
| **Student** | `Student-02` | `Student-02` |
| **Professor** | `Professor-01` | `Professor-01` |

> **Heads up:** Because these shared demo accounts use temporary passwords (same as username), you will see a reminder banner to change the password after logging in. Please **leave the demo passwords unchanged** so other visitors can sign in too. **HOD** access is intentionally kept private and provisioned via environment variables on deployment.

---

## Preview

![Sign-in](docs/ScreenShots/sign-in.png)
![HOD Registry & Admission](docs/ScreenShots/hod-registry.png)
![Student Schedule](docs/ScreenShots/student-schedule.png)
![Student Attendance](docs/ScreenShots/student-attendance.png)
![Student Marks](docs/ScreenShots/student-marks.png)

---

## Why LabLedger?

Lab practicals commonly run on paper registers and shared Excel sheets, leading to predictable issues:
- Marks can be edited silently with no record of **who** changed what or **when**.
- Professors lose track of which experiments were actually conducted vs. remaining.
- Students have no easy way to verify their own attendance or marks across subjects.
- Concurrent edits by staff can overwrite each other without warning.

LabLedger solves this with four core principles:
1. **One source of truth** — users, batches, labs, subjects, experiments, sessions, attendance, and marks live in one PostgreSQL schema.
2. **Backend-enforced roles** — every endpoint is protected by Spring Security (`@PreAuthorize` + `AuthorizationService`), not just hidden buttons in the UI.
3. **Nothing changes silently** — every marks create or update writes an append-only row to `marks_audit_log` (`old_value`, `new_value`, `changed_by`, `changed_at`).
4. **Safe concurrency & dates** — strict `@Version` optimistic locking returns `409 Conflict` on stale/missing versions, and future sessions (`session_date > today`) cannot be edited.

---

## Roles & Capabilities

| Role | Sections | Can do | Cannot do |
|---|---|---|---|
| **HOD** | `About`, `Schedule`, `Experiments`, `Registry`, `Manage sessions`, `Audits` | Create accounts and profiles, auto-allocate students into divisions/sub-batches (21 per division, 3 sub-batches of 7), manage labs & professor-subject assignments, schedule sessions (with optional linked `experimentId`), view experiment status across all subjects, audit attendance and marks | Edit marks directly; delete audit history |
| **Lab Assistant** | `About`, `Schedule` | View assigned labs and sessions, take/update attendance and enter/update marks (out of each experiment's `max_marks`) for today's or past sessions | Access unassigned labs/sessions; edit future sessions; browse department-wide subjects/experiments |
| **Professor** | `About`, `Schedule`, `Experiments`, `Syllabus` | View assigned sessions, see `Done` / `Remaining` status strictly for experiments taught in **their own** sessions (filtered by assigned subject tiles), add/edit syllabus experiments (before marks exist), inspect attendance & marks audit history | Enter or alter marks or attendance; view another professor's session-only experiment status |
| **Student** | `About`, `Schedule`, `Attendance`, `Marks` | View own batch schedule, view attendance as a bar graph and drill into a monthly present/absent calendar, view marks per subject with scheduled dates (when ungraded) and batch standing (`Ahead` / `On track` / `Behind` using aggregates only) | Edit anything; view another student's individual marks or attendance |

---

## How Login & Authentication Work

1. **Initial HOD bootstrap (no hardcoded demo HOD in SQL)**
   - On backend startup, `HodBootstrapRunner` checks if any `HOD` exists in `users`.
   - If none exists, it creates the initial HOD from `HOD_USERNAME`, `HOD_EMAIL`, `HOD_PASSWORD` (minimum 8 characters, must not match username), and optional `HOD_DOB` (`YYYY-MM-DD`).
   - Subsequent restarts skip bootstrapping automatically.
2. **Account provisioning (HOD-only)**
   - There is **no public signup**. The HOD creates accounts via `POST /api/users` and then creates the matching Student, Professor, or Lab Assistant profile.
   - New accounts receive a **temporary password equal to their `username`**.
   - On login, the API returns `passwordChangeRequired: true` whenever the password still matches the username, and the dashboard displays a warning banner linking to `POST /api/auth/change-password`.
3. **Role-checked JWT login & request flow**
   - On the Sign-In screen, users pick their role first; if the authenticated account's backend role does not match the selected role, login is rejected client-side before opening a dashboard.
   - A valid login issues a stateless HS256 JWT (`Authorization: Bearer <token>`, default 24h expiry).
   - Refreshing the browser calls `GET /api/auth/me` to restore the active session.
   - Disabled (`active = false`) accounts are rejected at login (`401`) and by `JwtAuthenticationFilter`.
   - Any `401` on a protected endpoint clears the stored token and returns the user to Sign-In with a notice showing the endpoint path.

```mermaid
flowchart LR
    A["Client (React)"] -->|"POST /api/auth/login"| B["AuthController"]
    B --> C["AuthenticationManager (BCrypt)"]
    C --> D["JwtService issues JWT"]
    D --> A
    A -->|"Request + Bearer JWT"| E["JwtAuthenticationFilter"]
    E -->|"Valid token & enabled user"| F["SecurityContext"]
    F --> G["AuthorizationFilter"]
    G --> H["@PreAuthorize / AuthorizationService"]
    H --> I["Controller → Service → PostgreSQL"]
```

---

## Security & Data Integrity Highlights

- **Stateless JWT auth** (`JJWT 0.12.6`) with `BCryptPasswordEncoder`; no server-side HTTP sessions.
- **Strict authorization** via `@EnableMethodSecurity` (`@PreAuthorize`) and ownership/assignment checks in `AuthorizationService`.
- **Optimistic locking (`@Version`)** on `users`, `lab_assistant`, `lab`, `experiment`, `lab_session`, `attendance`, and `marks` — stale or missing versions on updates fail with `409 Conflict`.
- **Future-session edit locks** (`409 Conflict` via `SessionModificationNotAllowedException`) enforced in both `AttendanceService` and `MarksService`, mirrored in the UI.
- **Append-only `marks_audit_log`** recording every mark creation and modification with no update/delete endpoint.
- **Privacy-safe student analytics** — batch standing (`AHEAD`, `ON_TRACK`, `BEHIND`) is calculated server-side from aggregate batch averages; individual classmate marks are never exposed to students.
- **Production hardening** — `spring.jpa.open-in-view=false`, Swagger/OpenAPI disabled in `prod`, strict CORS allowlist via `APP_ALLOWED_ORIGINS`, and `/error` permitted so unhandled errors never masquerade as `401`.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Java 21, Spring Boot 3.2, Spring Web, Spring Data JPA, Spring Security, Bean Validation, JJWT 0.12.6, springdoc-openapi 2.2, Apache POI 5.2.3, Lombok |
| **Frontend** | React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4, View Transitions API, `write-excel-file` |
| **Database** | PostgreSQL (Supabase in production) |
| **Testing** | JUnit 5, Spring Boot Test, Spring Security Test (122 automated tests) |
| **Deployment** | Render (multi-stage Docker image), Vercel (static Vite build), Supabase (PostgreSQL with Session pooler) |

---

## Data Model

Schema source: [backend/database/LabLedger.sql](backend/database/LabLedger.sql) (13 tables):

- **Accounts:** `users`
- **Academic structure:** `batch`, `subject`
- **Profiles (1:1 with `users`):** `student`, `lab_assistant`, `professor`
- **Labs & assignments:** `lab`, `professor_subject`
- **Experiments & scheduling:** `experiment`, `lab_session` (includes optional `experiment_id` FK)
- **Records & audit:** `attendance`, `marks`, `marks_audit_log`

---

## API Overview

Full endpoint details and request/response notes are maintained in [docs/LabLedger_API_Endpoint_Tracker_Updated_9_Dec_2026.md](docs/LabLedger_API_Endpoint_Tracker_Updated_9_Dec_2026.md).

| Area | Key Endpoints |
|---|---|
| **Auth** | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password` |
| **Users & Profiles** | `/api/users`, `/api/students`, `/api/professor`, `/api/lab-assistants` |
| **Batches, Subjects & Labs** | `/api/batch`, `/api/batch/{id}/students`, `/api/subject`, `/api/subject/{subjectName}/professors`, `/api/labs` |
| **Sessions & Professor Views** | `/api/sessions`, `/api/students/{rollNo}/sessions`, `GET /api/professor/me/subjects`, `GET /api/professor/me/subjects/{subjectName}/experiments/status` |
| **Experiments** | `GET/POST /api/subjects/{subjectName}/experiments`, `PUT /api/experiments/{id}` |
| **Attendance** | `/api/sessions/{id}/roster`, `/api/sessions/{id}/attendance`, `/api/students/{rollNo}/attendance`, `GET /api/students/{rollNo}/attendance/calendar?subjectName=&month=YYYY-MM`, `/api/batches/{id}/attendance` |
| **Marks & Audit** | `PUT /api/experiments/{id}/marks/{rollNo}`, `POST/GET /api/experiments/{id}/marks`, `/api/students/{rollNo}/marks`, `GET /api/students/{rollNo}/marks/overview?subjectName=`, `GET /api/marks/{id}/history`, `/api/students/{rollNo}/experiments/remaining` |

---

## Project Structure

```text
LabLedger-main/
├── backend/
│   ├── Dockerfile                          # Multi-stage Maven → Temurin 21 JRE image
│   ├── pom.xml
│   ├── database/
│   │   ├── LabLedger.sql                   # Full PostgreSQL schema (13 tables)
│   │   └── add-lab-session-experiment-id.sql
│   └── src/
│       ├── main/java/com/labledger/        # config, controller, dto, entity, exception, repository, security, service
│       ├── main/resources/                 # application.properties.example, application-prod.properties
│       └── test/java/com/labledger/        # 122 unit, controller, and authorization tests
├── frontend/
│   ├── package.json
│   ├── vite.config.ts                      # Dev proxy /api → http://localhost:8080
│   └── src/
│       ├── assets/                         # Theme-aware PNG logo assets (.gitattributes opts out of LFS)
│       ├── components/                     # Logo, DashboardShell, ScheduleSquares, SubjectTiles, workbench tabs
│       ├── lib/                            # api.ts, viewTransition.ts, dates.ts
│       └── pages/                          # AccessPage, HodPage, LabAssistantPage, ProfessorPage, StudentPage
├── docs/                                   # Logo, initial screenshots, API endpoint tracker
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites
- **Java 21** and **Maven**
- **Node.js 20+** and **pnpm**
- **PostgreSQL 16+**

### 1. Database Setup
Create a PostgreSQL database named `LabLedger`, then run [backend/database/LabLedger.sql](backend/database/LabLedger.sql) against it.

*(For an existing database created before `experiment_id` was added to `lab_session`, run `backend/database/add-lab-session-experiment-id.sql`.)*

### 2. Backend Config & Environment Variables
Copy the template `application.properties.example` to `application.properties` (which is gitignored):

```powershell
Copy-Item backend/src/main/resources/application.properties.example backend/src/main/resources/application.properties
```

Then create `backend/.env` (never commit real secrets):

```properties
DB_USERNAME=postgres
DB_PASSWORD=<YOUR_LOCAL_DB_PASSWORD>
JWT_SECRET=<YOUR_RANDOM_32+_CHAR_SECRET>
HOD_USERNAME=<YOUR_HOD_USERNAME>
HOD_EMAIL=<YOUR_HOD_EMAIL>
HOD_PASSWORD=<STRONG_PASSWORD_MIN_8_CHARS>
# Optional:
HOD_DOB=2000-01-01
```

### 3. Run Backend & Frontend
In PowerShell (two separate terminals):

```powershell
# Terminal 1 — Backend (http://localhost:8080)
mvn -f backend/pom.xml spring-boot:run
```

```powershell
# Terminal 2 — Frontend (http://localhost:8443, proxies /api to :8080)
pnpm --dir frontend install
pnpm --dir frontend run dev
```

*(Swagger UI is available locally at `http://localhost:8080/swagger-ui.html` and disabled when `SPRING_PROFILES_ACTIVE=prod`.)*

### 4. Run Tests & Production Build

```powershell
# Backend tests (122 tests)
mvn -f backend/pom.xml test

# Frontend type-check & build
pnpm --dir frontend exec tsc --noEmit
pnpm --dir frontend run build
```

---

## Deployment Overview

- **Database (Supabase):** Run `backend/database/LabLedger.sql` in the SQL Editor and connect via the IPv4 **Session pooler** (`port 5432`, DB `postgres`, user `postgres.<PROJECT_REF>`). Enable RLS on tables if desired (`postgres` role used by Spring Boot bypasses RLS).
- **Backend (Render):** Deploy as a **Docker** web service using `backend/Dockerfile` with `SPRING_PROFILES_ACTIVE=prod`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `APP_ALLOWED_ORIGINS` (exact frontend origin, no trailing slash), and `HOD_USERNAME` / `HOD_EMAIL` / `HOD_PASSWORD`.
- **Frontend (Vercel):** Set Root Directory to `frontend`, Build Command to `pnpm run build`, Output Directory to `dist`, and `VITE_API_BASE_URL` to your Render backend URL.
  - Note: [frontend/src/assets/.gitattributes](frontend/src/assets/.gitattributes) opts logo PNGs out of Git LFS so Vercel serves real image files without LFS hydration.

---

## Next Improvements

- PostgreSQL sequence for `student.roll_no` generation (avoiding concurrent `count() + 1` collisions)
- Public `GET /api/health` endpoint for uptime monitoring / keeping Render warm
- Login rate limiting & removing `--enable-preview` compiler flag if unused
- Excel import/export workflows

### Planned: Notifications

- **In-app notifications (MVP):** Add a `notification` table (`user_id`, `type`, `title`, `body`, `ref_type`, `ref_id`, `read_at`, `created_at`) scoped strictly to the authenticated user. Trigger notifications transactionally on session, attendance, and marks events, expose `/api/notifications` endpoints (`list`, `unread-count`, `mark read`, `mark all read`), and display a bell icon + drawer in the dashboard header with visibility-aware polling (every 30–60s).
- **Web Push (optional):** Service worker + `manifest.json` on Vercel, VAPID keys in Render env vars, and a `push_subscription` table to alert users asynchronously even when the app is closed.
- **Email alerts (optional):** Send transactional emails (e.g., via Resend or Brevo HTTP API) asynchronously to `users.email` for critical events like account creation or marks updates.

---

## License

To be decided.
