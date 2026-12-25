-- LabLedger Full Schema 

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------- Accounts ----------
CREATE TABLE users (
    id            BIGSERIAL    PRIMARY KEY,
    username      VARCHAR(40)  NOT NULL UNIQUE,
    email         VARCHAR(150) NOT NULL UNIQUE,
    dob           DATE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    version       BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT chk_users_role CHECK (role IN ('HOD', 'PROFESSOR', 'LAB_ASSISTANT', 'STUDENT'))
);

-- ---------- Academic structure ----------
CREATE TABLE batch (
    id   BIGSERIAL   PRIMARY KEY,
    name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE subject (
    id   BIGSERIAL    PRIMARY KEY,
    code VARCHAR(20)  NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL
);

-- ---------- People (1:1 with users) ----------
CREATE TABLE student (
    id       BIGSERIAL    PRIMARY KEY,
    user_id  BIGINT       NOT NULL UNIQUE REFERENCES users (id),
    roll_no  VARCHAR(20)  NOT NULL UNIQUE,
    name     VARCHAR(100) NOT NULL,
    batch_id BIGINT       NOT NULL REFERENCES batch (id)
);
CREATE INDEX idx_student_batch ON student (batch_id);

CREATE TABLE lab_assistant (
    id         BIGSERIAL    PRIMARY KEY,
    user_id    BIGINT       NOT NULL UNIQUE REFERENCES users (id),
    staff_id   VARCHAR(20)  NOT NULL UNIQUE,
    name       VARCHAR(100) NOT NULL,
    isassigned BOOLEAN      NOT NULL DEFAULT FALSE,
    version    BIGINT       NOT NULL DEFAULT 0
);

CREATE TABLE professor (
    id         BIGSERIAL    PRIMARY KEY,
    user_id    BIGINT       NOT NULL UNIQUE REFERENCES users (id),
    faculty_id VARCHAR(20)  NOT NULL UNIQUE,
    name       VARCHAR(100) NOT NULL
);

-- ---------- Labs & Subject Assignments ----------
CREATE TABLE lab (
    id           BIGSERIAL   PRIMARY KEY,
    name         VARCHAR(60) NOT NULL UNIQUE,
    assistant_id BIGINT      NOT NULL REFERENCES lab_assistant (id),
    version      BIGINT      NOT NULL DEFAULT 0
);
CREATE INDEX idx_lab_assistant ON lab (assistant_id);

-- Which professor teaches which subject (many-to-many).
CREATE TABLE professor_subject (
    id           BIGSERIAL PRIMARY KEY,
    professor_id BIGINT    NOT NULL REFERENCES professor (id),
    subject_id   BIGINT    NOT NULL REFERENCES subject (id),
    CONSTRAINT uq_professor_subject UNIQUE (professor_id, subject_id)
);
CREATE INDEX idx_professor_subject_prof ON professor_subject (professor_id);
CREATE INDEX idx_professor_subject_subj ON professor_subject (subject_id);

-- ---------- Experiments ----------
CREATE TABLE experiment (
    id         BIGSERIAL    PRIMARY KEY,
    subject_id BIGINT       NOT NULL REFERENCES subject (id),
    exp_no     SMALLINT     NOT NULL,
    title      VARCHAR(120) NOT NULL,
    max_marks  SMALLINT     NOT NULL,
    version    BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT chk_experiment_max CHECK (max_marks > 0),
    CONSTRAINT uq_experiment_subject_no UNIQUE (subject_id, exp_no)
);

-- ---------- Sessions ----------
-- professor_subject_id enforces that the professor is assigned to that subject;
-- lab_id and batch_id assign the physical lab and student batch;
-- experiment_id optionally records which experiment is taught in this session.
CREATE TABLE lab_session (
    id                   BIGSERIAL PRIMARY KEY,
    professor_subject_id BIGINT    NOT NULL REFERENCES professor_subject (id),
    lab_id               BIGINT    NOT NULL REFERENCES lab (id),
    batch_id             BIGINT    NOT NULL REFERENCES batch (id),
    experiment_id        BIGINT    REFERENCES experiment (id),
    session_date         DATE      NOT NULL,
    start_time           TIME      NOT NULL,
    end_time             TIME      NOT NULL,
    version              BIGINT    NOT NULL DEFAULT 0,
    CONSTRAINT chk_session_times CHECK (end_time > start_time),
    CONSTRAINT uq_session_batch_slot UNIQUE (batch_id, session_date, start_time)
);
CREATE INDEX idx_session_prof_subj  ON lab_session (professor_subject_id);
CREATE INDEX idx_session_lab        ON lab_session (lab_id);
CREATE INDEX idx_session_batch_date ON lab_session (batch_id, session_date);
CREATE INDEX idx_session_experiment ON lab_session (experiment_id);

-- ---------- Attendance ----------
CREATE TABLE attendance (
    id             BIGSERIAL   PRIMARY KEY,
    lab_session_id BIGINT      NOT NULL REFERENCES lab_session (id),
    student_id     BIGINT      NOT NULL REFERENCES student (id),
    status         VARCHAR(7)  NOT NULL,
    marked_by      BIGINT      NOT NULL REFERENCES lab_assistant (id),
    marked_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    version        BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT chk_attendance_status CHECK (status IN ('PRESENT', 'ABSENT')),
    CONSTRAINT uq_attendance_session_student UNIQUE (lab_session_id, student_id)
);
CREATE INDEX idx_attendance_student ON attendance (student_id);

-- ---------- Marks ----------
CREATE TABLE marks (
    id             BIGSERIAL   PRIMARY KEY,
    student_id     BIGINT      NOT NULL REFERENCES student (id),
    experiment_id  BIGINT      NOT NULL REFERENCES experiment (id),
    marks_obtained SMALLINT    NOT NULL,
    entered_by     BIGINT      NOT NULL REFERENCES lab_assistant (id),
    entered_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    version        BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT chk_marks_nonnegative CHECK (marks_obtained >= 0),
    CONSTRAINT uq_marks_student_experiment UNIQUE (student_id, experiment_id)
);
CREATE INDEX idx_marks_experiment ON marks (experiment_id);

CREATE TABLE marks_audit_log (
    id         BIGSERIAL   PRIMARY KEY,
    marks_id   BIGINT      NOT NULL REFERENCES marks (id),
    old_value  SMALLINT,
    new_value  SMALLINT    NOT NULL,
    changed_by BIGINT      NOT NULL REFERENCES lab_assistant (id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_marks ON marks_audit_log (marks_id);

-- ---------- Initial HOD ----------
-- The initial HOD account is created automatically on first backend startup
-- from HOD_USERNAME, HOD_EMAIL, HOD_PASSWORD (and optional HOD_DOB) in .env / environment.