-- A registration hint, separate from the account verified through Instagram OAuth.
ALTER TABLE ambassadors ADD COLUMN IF NOT EXISTS declared_instagram_handle VARCHAR(30);
