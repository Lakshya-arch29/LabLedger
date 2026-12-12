-- LabLedger V1: accounts, people, labs, sessions and attendance.
-- Experiments, marks and the marks audit log come in V2.

-- ---------- Accounts ----------
-- One login account per person. Profile details live in the role tables below.
CREATE TABLE users (
    id            BIGSERIAL    PRIMARY KEY,
    login_id      VARCHAR(40)  NOT NULL UNIQUE,   -- what people type at sign-in, e.g. FAC-2041
    password_hash VARCHAR(255) NOT NULL,          -- BCrypt hash, never the password
    role          VARCHAR(20)  NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_users_role CHECK (role IN ('HOD', 'PROFESSOR', 'LAB_ASSISTANT', 'STUDENT'))
);

-- ---------- Academic structure ----------
CREATE TABLE batch (
    id   BIGSERIAL   PRIMARY KEY,
    name VARCHAR(20) NOT NULL UNIQUE               -- e.g. COMP-C3
);

CREATE TABLE subject (
    id   BIGSERIAL    PRIMARY KEY,
    code VARCHAR(20)  NOT NULL UNIQUE,             -- e.g. DBMS
    name VARCHAR(100) NOT NULL
);

-- ---------- People (one profile per account) ----------
CREATE TABLE student (
    id       BIGSERIAL    PRIMARY KEY,
    user_id  BIGINT       NOT NULL UNIQUE REFERENCES users (id),
    roll_no  VARCHAR(20)  NOT NULL UNIQUE,
    name     VARCHAR(100) NOT NULL,
    batch_id BIGINT       NOT NULL REFERENCES batch (id)
);
CREATE INDEX idx_student_batch ON student (batch_id);

CREATE TABLE lab_assistant (
    id       BIGSERIAL    PRIMARY KEY,
    user_id  BIGINT       NOT NULL UNIQUE REFERENCES users (id),
    staff_id VARCHAR(20)  NOT NULL UNIQUE,
    name     VARCHAR(100) NOT NULL
);

CREATE TABLE professor (
    id         BIGSERIAL    PRIMARY KEY,
    user_id    BIGINT       NOT NULL UNIQUE REFERENCES users (id),
    faculty_id VARCHAR(20)  NOT NULL UNIQUE,
    name       VARCHAR(100) NOT NULL
);

-- ---------- Labs ----------
-- Every lab has exactly one assistant; one assistant can run several labs.
CREATE TABLE lab (
    id           BIGSERIAL    PRIMARY KEY,
    name         VARCHAR(60)  NOT NULL UNIQUE,     -- e.g. Systems Lab 3
    assistant_id BIGINT       NOT NULL REFERENCES lab_assistant (id)
);
CREATE INDEX idx_lab_assistant ON lab (assistant_id);

-- Which professor is assigned to which lab (many-to-many).
-- It has its own id so a session can point at one assignment.
CREATE TABLE professor_lab (
    id           BIGSERIAL PRIMARY KEY,
    professor_id BIGINT NOT NULL REFERENCES professor (id),
    lab_id       BIGINT NOT NULL REFERENCES lab (id),
    CONSTRAINT uq_professor_lab UNIQUE (professor_id, lab_id)
);

-- ---------- Sessions ----------
-- One row per lab session. professor_lab_id gives both the professor and the lab.
-- A lab must not be double-booked; the database cannot check that from this table,
-- so the service checks for overlapping sessions before saving.
CREATE TABLE lab_session (
    id               BIGSERIAL PRIMARY KEY,
    professor_lab_id BIGINT    NOT NULL REFERENCES professor_lab (id),
    batch_id         BIGINT    NOT NULL REFERENCES batch (id),
    subject_id       BIGINT    NOT NULL REFERENCES subject (id),
    session_date     DATE      NOT NULL,
    start_time       TIME      NOT NULL,
    end_time         TIME      NOT NULL,
    CONSTRAINT chk_session_times CHECK (end_time > start_time),
    CONSTRAINT uq_session_batch_slot UNIQUE (batch_id, session_date, start_time)   -- no double-booked batch
);
CREATE INDEX idx_session_professor_lab ON lab_session (professor_lab_id);
CREATE INDEX idx_session_batch_date    ON lab_session (batch_id, session_date);

-- ---------- Attendance ----------
-- One row per student per session. ABSENT is stored explicitly so
-- "absent" can be told apart from "never marked".
CREATE TABLE attendance (
    id             BIGSERIAL   PRIMARY KEY,
    lab_session_id BIGINT      NOT NULL REFERENCES lab_session (id),
    student_id     BIGINT      NOT NULL REFERENCES student (id),
    status         VARCHAR(7)  NOT NULL,
    marked_by      BIGINT      NOT NULL REFERENCES lab_assistant (id),   -- the assistant that marked it
    marked_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_attendance_status CHECK (status IN ('PRESENT', 'ABSENT')),
    CONSTRAINT uq_attendance_session_student UNIQUE (lab_session_id, student_id)
);
CREATE INDEX idx_attendance_student ON attendance (student_id);
