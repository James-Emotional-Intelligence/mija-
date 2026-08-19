-- Rollback migration 0003
DROP INDEX idx_sessions_token_hash ON sessions;

ALTER TABLE sessions
  MODIFY COLUMN token VARCHAR(700) NOT NULL,
  DROP COLUMN token_hash,
  DROP COLUMN last_seen_at,
  DROP COLUMN revoked_at;
