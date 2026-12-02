CREATE TABLE IF NOT EXISTS instagram_manual_jobs (
    job_id BIGSERIAL PRIMARY KEY,
    requested_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'QUEUED'
        CHECK (status IN ('QUEUED','RUNNING','COMPLETED','PARTIAL')),
    target_post_ids JSONB NOT NULL,
    changed_campaign_ids JSONB NOT NULL DEFAULT '[]',
    total INT NOT NULL,
    processed INT NOT NULL DEFAULT 0,
    succeeded INT NOT NULL DEFAULT 0,
    failed INT NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ
);
