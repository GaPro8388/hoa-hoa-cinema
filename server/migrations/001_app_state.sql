-- Run using the dedicated Group 7 backend database role, never an anon key.
CREATE SCHEMA IF NOT EXISTS hhc_private;
REVOKE ALL ON SCHEMA hhc_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS hhc_private.app_state (
  id integer PRIMARY KEY CHECK (id = 1),
  data jsonb NOT NULL
);
ALTER TABLE hhc_private.app_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hhc_private.app_state FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
    REVOKE ALL ON SCHEMA hhc_private FROM anon;
    REVOKE ALL ON hhc_private.app_state FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
    REVOKE ALL ON SCHEMA hhc_private FROM authenticated;
    REVOKE ALL ON hhc_private.app_state FROM authenticated;
  END IF;
END $$;
