ALTER TABLE ambassadors ADD COLUMN IF NOT EXISTS instagram_connection_handle VARCHAR(30);
ALTER TABLE ambassadors ADD COLUMN IF NOT EXISTS instagram_switch_allowed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE campaign_posts ADD COLUMN IF NOT EXISTS submitted_instagram_id VARCHAR(100);

-- Existing verified connections are preserved. Keep their current username as
-- the expected handle while retaining the original registration username.
UPDATE ambassadors a SET instagram_connection_handle=lower(s.profile_handle)
FROM social_accounts s WHERE s.ambassador_id=a.ambassador_id AND s.platform='INSTAGRAM'
    AND s.verified AND a.instagram_connection_handle IS NULL
    AND lower(s.profile_handle) IS DISTINCT FROM a.declared_instagram_handle;
UPDATE campaign_posts cp SET submitted_instagram_id=s.platform_user_id
FROM social_accounts s WHERE s.ambassador_id=cp.ambassador_id AND s.platform='INSTAGRAM'
    AND s.verified AND cp.platform='INSTAGRAM' AND cp.submitted_instagram_id IS NULL;

CREATE OR REPLACE FUNCTION verify_declared_instagram_handle() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    expected_handle TEXT;
BEGIN
    IF NEW.platform IS DISTINCT FROM 'INSTAGRAM' OR NEW.verified IS NOT TRUE THEN
        RETURN NEW;
    END IF;
    IF EXISTS (SELECT 1 FROM social_accounts s WHERE s.ambassador_id=NEW.ambassador_id
        AND s.platform='INSTAGRAM' AND s.verified AND s.platform_user_id<>NEW.platform_user_id)
    THEN
        RAISE EXCEPTION 'Disconnect your current Instagram account before switching.'
            USING ERRCODE='23514', CONSTRAINT='instagram_disconnect_before_switch';
    END IF;
    SELECT COALESCE(instagram_connection_handle, declared_instagram_handle) INTO expected_handle
    FROM ambassadors WHERE ambassador_id=NEW.ambassador_id;
    IF expected_handle IS NOT NULL AND lower(NEW.profile_handle) IS DISTINCT FROM lower(expected_handle)
        AND NOT EXISTS (SELECT 1 FROM social_accounts s WHERE s.ambassador_id=NEW.ambassador_id
            AND s.platform='INSTAGRAM' AND s.verified AND s.platform_user_id=NEW.platform_user_id)
    THEN
        RAISE EXCEPTION 'Use the Instagram username saved in your portal profile.'
            USING ERRCODE='23514', CONSTRAINT='instagram_handle_matches_profile';
    END IF;
    RETURN NEW;
END
$$;

CREATE TRIGGER verify_instagram_username BEFORE INSERT OR UPDATE OF
    verified,platform,platform_user_id,ambassador_id,profile_handle ON social_accounts
    FOR EACH ROW EXECUTE FUNCTION verify_declared_instagram_handle();
