-- Manual Instagram tester pilot: record when a Meta app administrator invited the
-- supplied username and when the ambassador accepted. Connected and metrics-verified
-- stages are derived from verified social accounts and verified campaign posts.
ALTER TABLE ambassadors ADD COLUMN IF NOT EXISTS tester_invited_at TIMESTAMPTZ;
ALTER TABLE ambassadors ADD COLUMN IF NOT EXISTS tester_accepted_at TIMESTAMPTZ;
