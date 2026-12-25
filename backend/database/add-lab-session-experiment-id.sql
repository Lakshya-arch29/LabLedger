-- Migration: link each lab session to the experiment taught (optional/nullable)
-- Run against your local LabLedger PostgreSQL database before starting the backend (ddl-auto=validate).

ALTER TABLE lab_session
    ADD COLUMN IF NOT EXISTS experiment_id BIGINT REFERENCES experiment (id);

CREATE INDEX IF NOT EXISTS idx_session_experiment
    ON lab_session (experiment_id);
