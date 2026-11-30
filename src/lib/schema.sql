-- =========================================================================
-- My Personal AI Relational Database Schema (PostgreSQL & MySQL Compatible)
-- =========================================================================

-- 1. Personas Table
CREATE TABLE IF NOT EXISTS personas (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  relationship VARCHAR(64) NOT NULL,
  custom_relationship_label VARCHAR(128),
  gender VARCHAR(32) NOT NULL DEFAULT 'Female',
  wake_phrase VARCHAR(128) NOT NULL,
  personality_traits TEXT NOT NULL, -- JSON array of strings
  speaking_style TEXT NOT NULL,
  voice_style VARCHAR(64) NOT NULL,
  avatar_preset VARCHAR(64) NOT NULL,
  accent_color VARCHAR(32) NOT NULL DEFAULT '#818cf8',
  bio TEXT,
  greeting TEXT NOT NULL,
  proactive_frequency VARCHAR(32) NOT NULL DEFAULT 'balanced',
  status VARCHAR(32) NOT NULL DEFAULT 'resting',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Chat Messages Table
CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(64) PRIMARY KEY,
  persona_id VARCHAR(64) NOT NULL,
  sender VARCHAR(16) NOT NULL, -- 'user' or 'persona'
  text TEXT NOT NULL,
  timestamp VARCHAR(64) NOT NULL,
  emotion VARCHAR(32),
  via_voice BOOLEAN DEFAULT FALSE,
  noted_memory TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_persona_chat (persona_id)
);

-- 3. Memory Items Table (Long-term Context & Facts)
CREATE TABLE IF NOT EXISTS memory_items (
  id VARCHAR(64) PRIMARY KEY,
  persona_id VARCHAR(64) NOT NULL,
  fact TEXT NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'Health',
  pinned BOOLEAN DEFAULT FALSE,
  impact TEXT,
  created_at VARCHAR(64) NOT NULL,
  INDEX idx_persona_memory (persona_id)
);

-- 4. Reminders Table
CREATE TABLE IF NOT EXISTS reminders (
  id VARCHAR(64) PRIMARY KEY,
  persona_id VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'Routine',
  time VARCHAR(32) NOT NULL,
  repeat_rule VARCHAR(32) NOT NULL DEFAULT 'Daily',
  channel VARCHAR(32) NOT NULL DEFAULT 'call',
  enabled BOOLEAN DEFAULT TRUE,
  completed_today BOOLEAN DEFAULT FALSE,
  note TEXT,
  last_triggered_at VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_persona_reminder (persona_id)
);

-- 5. Interaction Logs Table (Call & Proactive Message History)
CREATE TABLE IF NOT EXISTS interaction_logs (
  id VARCHAR(64) PRIMARY KEY,
  persona_id VARCHAR(64) NOT NULL,
  type VARCHAR(32) NOT NULL, -- 'call' or 'proactive_message'
  direction VARCHAR(32) NOT NULL DEFAULT 'incoming',
  status VARCHAR(32) NOT NULL,
  summary TEXT NOT NULL,
  transcript_snippet TEXT,
  duration_seconds INT,
  timestamp VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_persona_interaction (persona_id)
);
