// ============================================================
// Arctiv — Shared TypeScript Types
// ============================================================

// ── Enums (mirror DB ENUMs) ─────────────────────────────────
export type UserRole = "client" | "manager" | "agency";
export type SocialPlatform = "instagram" | "facebook" | "twitter" | "linkedin" | "tiktok";
export type AccessStatus = "active" | "revoked";
export type RelationshipStatus = "pending" | "active" | "dismissed";
export type ContentStatus = "draft" | "pending_approval" | "approved" | "rejected" | "published";
export type NotificationType =
  | "content_pending"
  | "content_approved"
  | "content_rejected"
  | "access_granted"
  | "access_revoked"
  | "hire_request"
  | "hire_accepted"
  | "dismissed"
  | "new_message"
  | "report_ready";

// ── DB Row types ────────────────────────────────────────────
export interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  specialties: string[] | null;
  availability: string | null;
  agency_name: string | null;
  team_size: number | null;
  created_at: string;
  updated_at: string;
}

export interface DbSocialAccount {
  id: string;
  owner_id: string;
  platform: SocialPlatform;
  account_name: string;
  platform_account_id: string | null;
  access_token_enc: string | null;
  token_expires_at: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbAccessGrant {
  id: string;
  social_account_id: string;
  granted_to_id: string;
  granted_by_id: string;
  status: AccessStatus;
  granted_at: string;
  revoked_at: string | null;
}

export interface DbRelationship {
  id: string;
  client_id: string;
  manager_id: string;
  status: RelationshipStatus;
  hired_at: string | null;
  dismissed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbConversation {
  id: string;
  created_at: string;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface DbHubPost {
  id: string;
  author_id: string;
  content: string;
  media_urls: string[];
  likes_count: number;
  created_at: string;
  updated_at: string;
}

export interface DbContentDraft {
  id: string;
  manager_id: string;
  client_id: string;
  social_account_id: string | null;
  caption: string | null;
  media_urls: string[];
  scheduled_at: string | null;
  status: ContentStatus;
  rejection_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

// ── API response shapes ─────────────────────────────────────
export interface ApiSuccess<T = unknown> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  details?: Record<string, string[]>;
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

// ── JWT Payload ─────────────────────────────────────────────
export interface JwtPayload {
  sub: string;       // user.id
  role: UserRole;
  jti: string;       // unique token id (for revocation)
  iat: number;
  exp: number;
}

// ── Session (decoded, attached to request) ──────────────────
export interface SessionUser {
  id: string;
  role: UserRole;
  jti: string;
}

// ── Safe public user (no password_hash) ─────────────────────
export type PublicUser = Omit<DbUser, "password_hash">;

// ── Manager/Agency profile for hub listing ──────────────────
export interface PublicProfile extends DbProfile {
  email: string;
  role: UserRole;
}
