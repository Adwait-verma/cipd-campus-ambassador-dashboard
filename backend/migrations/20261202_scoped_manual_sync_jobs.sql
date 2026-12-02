ALTER TABLE instagram_manual_jobs ADD COLUMN IF NOT EXISTS ambassador_id INT
    REFERENCES ambassadors(ambassador_id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS instagram_manual_jobs_scope_idx
    ON instagram_manual_jobs(ambassador_id,job_id DESC);
