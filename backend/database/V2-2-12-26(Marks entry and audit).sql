-- LabLedger V2: experiments, marks and the append-only marks audit log.

CREATE TABLE experiment (
    id         BIGSERIAL    PRIMARY KEY,
    subject_id BIGINT       NOT NULL REFERENCES subject (id),
    exp_no     SMALLINT     NOT NULL,
    title      VARCHAR(120) NOT NULL,
    max_marks  SMALLINT     NOT NULL,
    CONSTRAINT chk_experiment_max CHECK (max_marks > 0),
    CONSTRAINT uq_experiment_subject_no UNIQUE (subject_id, exp_no)
);

-- One row per student per experiment. A missing row means "not entered yet".
-- The service checks marks_obtained <= experiment.max_marks before saving.
CREATE TABLE marks (
    id             BIGSERIAL   PRIMARY KEY,
    student_id     BIGINT      NOT NULL REFERENCES student (id),
    experiment_id  BIGINT      NOT NULL REFERENCES experiment (id),
    marks_obtained SMALLINT    NOT NULL,
    entered_by     BIGINT      NOT NULL REFERENCES lab_assistant (id),
    entered_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_marks_nonnegative CHECK (marks_obtained >= 0),
    CONSTRAINT uq_marks_student_experiment UNIQUE (student_id, experiment_id)
);
CREATE INDEX idx_marks_experiment ON marks (experiment_id);

-- Append-only history of every mark entry and correction.
-- Rows are only ever inserted, never updated or deleted.
CREATE TABLE marks_audit_log (
    id         BIGSERIAL   PRIMARY KEY,
    marks_id   BIGINT      NOT NULL REFERENCES marks (id),
    old_value  SMALLINT,                               -- NULL when first entered
    new_value  SMALLINT    NOT NULL,
    changed_by BIGINT      NOT NULL REFERENCES lab_assistant (id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_marks ON marks_audit_log (marks_id);
