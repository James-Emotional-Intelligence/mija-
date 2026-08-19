-- Create sms_templates table
CREATE TABLE IF NOT EXISTS sms_templates (
  id VARCHAR(36) PRIMARY KEY,
  school_id VARCHAR(36) NOT NULL,
  code VARCHAR(50) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_school_code (school_id, code)
);

-- Create sms_usage_counters table
CREATE TABLE IF NOT EXISTS sms_usage_counters (
  id VARCHAR(36) PRIMARY KEY,
  school_id VARCHAR(36) NOT NULL,
  date DATE NOT NULL,
  count INT DEFAULT 0,
  daily_limit INT DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_school_date (school_id, date)
);

-- Create sms_delivery_logs table
CREATE TABLE IF NOT EXISTS sms_delivery_logs (
  id VARCHAR(36) PRIMARY KEY,
  school_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  recipient_phone_masked VARCHAR(255) NOT NULL,
  message_type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  idempotency_key VARCHAR(255) UNIQUE,
  provider_message_id VARCHAR(100),
  status VARCHAR(50) NOT NULL DEFAULT 'queued',
  retry_count INT DEFAULT 0,
  error_code VARCHAR(50),
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create notification_preferences table
CREATE TABLE IF NOT EXISTS notification_preferences (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  channel VARCHAR(50) NOT NULL,
  event_type VARCHAR(50) NOT NULL,
  is_enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_user_channel_event (user_id, channel, event_type)
);
