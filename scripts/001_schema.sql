-- ============================================================
-- Arctiv — Database Schema v1 (MVP)
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── ENUMs ───────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('client', 'manager', 'agency');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE social_platform AS ENUM ('instagram', 'facebook', 'twitter', 'linkedin', 'tiktok');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE access_status AS ENUM ('active', 'revoked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE relationship_status AS ENUM ('pending', 'active', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE content_status AS ENUM ('draft', 'pending_approval', 'approved', 'rejected', 'published');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM (
    'content_pending', 'content_approved', 'content_rejected',
    'access_granted', 'access_revoked',
    'hire_request', 'hire_accepted', 'dismissed',
    'new_message', 'report_ready'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── users ────────────────────────────────────────────────────
-- Core identity table. One row per account regardless of role.
CREATE TABLE IF NOT EXISTS users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  role          user_role   NOT NULL,
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);

-- ── sessions ─────────────────────────────────────────────────
-- Server-side session store. JWT jti is stored as token_hash.
CREATE TABLE IF NOT EXISTS sessions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT        NOT NULL UNIQUE,   -- SHA-256 of JWT jti
  ip_address  INET,
  user_agent  TEXT,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id    ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- ── profiles ─────────────────────────────────────────────────
-- Extended public profile for all roles.
CREATE TABLE IF NOT EXISTS profiles (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name    TEXT,
  avatar_url   TEXT,
  bio          TEXT,
  location     TEXT,
  website_url  TEXT,
  -- manager/agency specific
  specialties  TEXT[],     -- e.g. ['instagram', 'content_strategy']
  availability TEXT,       -- 'open' | 'busy' | 'unavailable'
  -- agency specific
  agency_name  TEXT,
  team_size    INT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);

-- ── social_accounts ──────────────────────────────────────────
-- Social media pages owned by clients (or agencies).
CREATE TABLE IF NOT EXISTS social_accounts (
  id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id            UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform            social_platform NOT NULL,
  account_name        TEXT            NOT NULL,   -- @handle or page name
  platform_account_id TEXT,                       -- platform's own ID
  access_token_enc    TEXT,                       -- AES-encrypted OAuth token
  token_expires_at    TIMESTAMPTZ,
  avatar_url          TEXT,
  is_active           BOOLEAN         NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_social_accounts_owner    ON social_accounts(owner_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_platform ON social_accounts(platform);

-- ── access_grants ────────────────────────────────────────────
-- Client grants a manager/agency access to a specific social account.
CREATE TABLE IF NOT EXISTS access_grants (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  social_account_id UUID          NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,
  granted_to_id     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  granted_by_id     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status            access_status NOT NULL DEFAULT 'active',
  granted_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  revoked_at        TIMESTAMPTZ,
  UNIQUE(social_account_id, granted_to_id)
);
CREATE INDEX IF NOT EXISTS idx_access_grants_account    ON access_grants(social_account_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_granted_to ON access_grants(granted_to_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_granted_by ON access_grants(granted_by_id);

-- ── client_manager_relationships ─────────────────────────────
-- Tracks which manager is hired by which client.
CREATE TABLE IF NOT EXISTS client_manager_relationships (
  id          UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   UUID                NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  manager_id  UUID                NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status      relationship_status NOT NULL DEFAULT 'pending',
  hired_at    TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  UNIQUE(client_id, manager_id)
);
CREATE INDEX IF NOT EXISTS idx_cmr_client_id  ON client_manager_relationships(client_id);
CREATE INDEX IF NOT EXISTS idx_cmr_manager_id ON client_manager_relationships(manager_id);

-- ── conversations ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── conversation_participants ────────────────────────────────
CREATE TABLE IF NOT EXISTS conversation_participants (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID        NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(conversation_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_cp_conversation ON conversation_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_cp_user         ON conversation_participants(user_id);

-- ── messages ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID        NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content         TEXT        NOT NULL,
  is_read         BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender       ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at   ON messages(created_at);

-- ── hub_posts ────────────────────────────────────────────────
-- Manager/Agency hub feed posts (LinkedIn-style).
CREATE TABLE IF NOT EXISTS hub_posts (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT        NOT NULL,
  media_urls  JSONB       DEFAULT '[]',  -- array of image/video URLs
  likes_count INT         NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_hub_posts_author     ON hub_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_hub_posts_created_at ON hub_posts(created_at DESC);

-- ── hub_post_likes ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hub_post_likes (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID        NOT NULL REFERENCES hub_posts(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- ── hub_post_comments ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hub_post_comments (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID        NOT NULL REFERENCES hub_posts(id) ON DELETE CASCADE,
  author_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_hub_comments_post ON hub_post_comments(post_id);

-- ── content_drafts ───────────────────────────────────────────
-- Content planned/drafted by a manager for a client's social account.
CREATE TABLE IF NOT EXISTS content_drafts (
  id                UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id        UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id         UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  social_account_id UUID           REFERENCES social_accounts(id) ON DELETE SET NULL,
  caption           TEXT,
  media_urls        JSONB          DEFAULT '[]',
  scheduled_at      TIMESTAMPTZ,
  status            content_status NOT NULL DEFAULT 'draft',
  rejection_note    TEXT,
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_drafts_manager   ON content_drafts(manager_id);
CREATE INDEX IF NOT EXISTS idx_drafts_client    ON content_drafts(client_id);
CREATE INDEX IF NOT EXISTS idx_drafts_status    ON content_drafts(status);
CREATE INDEX IF NOT EXISTS idx_drafts_scheduled ON content_drafts(scheduled_at);

-- ── notifications ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        notification_type NOT NULL,
  title       TEXT              NOT NULL,
  body        TEXT,
  metadata    JSONB             DEFAULT '{}',
  is_read     BOOLEAN           NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user    ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

-- ── updated_at trigger ───────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_social_accounts_updated_at
    BEFORE UPDATE ON social_accounts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_cmr_updated_at
    BEFORE UPDATE ON client_manager_relationships
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_drafts_updated_at
    BEFORE UPDATE ON content_drafts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_hub_posts_updated_at
    BEFORE UPDATE ON hub_posts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
