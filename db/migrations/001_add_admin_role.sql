-- Migration 001: Add admin role to users table
-- Safe to run multiple times (IF NOT EXISTS pattern)

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE;
    CREATE INDEX idx_users_is_admin ON users (is_admin) WHERE is_admin = TRUE;
    COMMENT ON COLUMN users.is_admin IS 'Grants access to the admin panel and content management API.';
  END IF;
END $$;
