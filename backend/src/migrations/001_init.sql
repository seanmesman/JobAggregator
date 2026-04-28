-- backend/src/migrations/001_init.sql
-- Migration initiale : table users avec rôles

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('user', 'admin');

CREATE TABLE IF NOT EXISTS users (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email       VARCHAR(255)  NOT NULL UNIQUE,
  password    VARCHAR(255)  NOT NULL,           -- bcrypt hash, work factor 12
  role        user_role     NOT NULL DEFAULT 'user',
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Index sur email utilisé à chaque login
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
