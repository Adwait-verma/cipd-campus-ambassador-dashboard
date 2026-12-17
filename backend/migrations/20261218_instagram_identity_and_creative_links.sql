WITH active_connections AS (
    SELECT s.account_id,s.ambassador_id,
           row_number() OVER(PARTITION BY s.platform_user_id ORDER BY s.account_id) AS position
    FROM social_accounts s JOIN ambassadors a USING(ambassador_id)
    WHERE s.platform='INSTAGRAM' AND s.verified AND a.status='ACTIVE' AND a.left_at IS NULL
), released AS (
    UPDATE social_accounts s SET verified=FALSE FROM active_connections ac
    WHERE s.account_id=ac.account_id AND ac.position>1
    RETURNING s.ambassador_id
)
UPDATE ambassadors a SET status='PENDING'
FROM released r WHERE a.ambassador_id=r.ambassador_id;

CREATE OR REPLACE FUNCTION lock_instagram_profile_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(826035);
    RETURN NULL;
END
$$;

CREATE OR REPLACE FUNCTION prevent_shared_active_instagram_profile() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    instagram_id TEXT;
    profile_id INT;
BEGIN
    IF TG_TABLE_NAME='social_accounts' THEN
        IF NEW.platform IS DISTINCT FROM 'INSTAGRAM' OR NEW.verified IS NOT TRUE THEN
            RETURN NEW;
        END IF;
        instagram_id := NEW.platform_user_id;
        profile_id := NEW.ambassador_id;
    ELSE
        IF NEW.status IS DISTINCT FROM 'ACTIVE' OR NEW.left_at IS NOT NULL THEN
            RETURN NEW;
        END IF;
        profile_id := NEW.ambassador_id;
        SELECT s.platform_user_id INTO instagram_id FROM social_accounts s
        WHERE s.ambassador_id=profile_id AND s.platform='INSTAGRAM' AND s.verified;
    END IF;
    IF EXISTS (
        SELECT 1 FROM social_accounts s JOIN ambassadors a USING(ambassador_id)
        WHERE s.platform='INSTAGRAM' AND s.platform_user_id=instagram_id AND s.verified
          AND s.ambassador_id<>profile_id AND a.status='ACTIVE' AND a.left_at IS NULL
    ) THEN
        RAISE EXCEPTION 'This Instagram account is already linked to an active ambassador profile.'
            USING ERRCODE='23505', CONSTRAINT='one_active_instagram_profile';
    END IF;
    RETURN NEW;
END
$$;

CREATE TRIGGER serialize_instagram_connection BEFORE INSERT OR UPDATE OF
    verified,platform,platform_user_id,ambassador_id ON social_accounts
    FOR EACH STATEMENT EXECUTE FUNCTION lock_instagram_profile_change();
CREATE TRIGGER serialize_ambassador_activation BEFORE UPDATE OF status,left_at ON ambassadors
    FOR EACH STATEMENT EXECUTE FUNCTION lock_instagram_profile_change();
CREATE TRIGGER verify_unique_instagram_connection BEFORE INSERT OR UPDATE OF
    verified,platform,platform_user_id,ambassador_id ON social_accounts
    FOR EACH ROW EXECUTE FUNCTION prevent_shared_active_instagram_profile();
CREATE TRIGGER verify_unique_ambassador_activation BEFORE UPDATE OF status,left_at ON ambassadors
    FOR EACH ROW EXECUTE FUNCTION prevent_shared_active_instagram_profile();

ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS creative_download_url TEXT;
