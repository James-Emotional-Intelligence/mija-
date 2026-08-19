-- Migration 0003: Fix auth sessions by hashing tokens to prevent data truncation issues
-- Add columns to sessions table
ALTER TABLE sessions 
  ADD COLUMN token_hash CHAR(64) NULL AFTER user_id,
  ADD COLUMN last_seen_at TIMESTAMP NULL AFTER ip_address,
  ADD COLUMN revoked_at TIMESTAMP NULL AFTER expires_at;

-- Populate token_hash for existing sessions using MySQL's SHA2 function
UPDATE sessions SET token_hash = SHA2(token, 256) WHERE token_hash IS NULL;

-- Modify columns to final constraints and add indexes
ALTER TABLE sessions 
  MODIFY COLUMN token VARCHAR(700) NULL,
  MODIFY COLUMN token_hash CHAR(64) NOT NULL;

CREATE UNIQUE INDEX idx_sessions_token_hash ON sessions(token_hash);
