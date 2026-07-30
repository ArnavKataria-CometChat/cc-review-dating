/**
 * TypeScript mirrors of the backend Pydantic schemas (see backend/app/schemas.py).
 * Kept 1:1 with the REST contract documented in README.md so the client and server
 * never drift. Every server-side user has a stable `id` + `role` — Phase B maps
 * these to CometChat users.
 */

export type Role = 'member' | 'moderator' | 'support' | 'admin';
export type UserStatus = 'active' | 'warned' | 'suspended';
export type LikeKind = 'like' | 'pass';
export type ReportStatus = 'open' | 'reviewing' | 'escalated' | 'resolved' | 'dismissed';

export interface Prefs {
  seeking?: string;
  distance_km?: number;
  age_range?: [number, number];
  [key: string]: unknown;
}

export interface Profile {
  display_name: string;
  age: number;
  bio: string;
  /** Intentionally empty for people — clients render name-derived initials. */
  photos: string[];
  prefs: Prefs;
}

export interface User {
  id: number;
  role: Role;
  name: string;
  email: string;
  status: UserStatus;
}

export interface Me extends User {
  profile: Profile | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DiscoveryCard {
  user_id: number;
  display_name: string;
  age: number;
  bio: string;
  photos: string[];
  prefs: Prefs;
}

export interface LikeResult {
  recorded: boolean;
  matched: boolean;
  match_id: number | null;
}

export interface Match {
  id: number;
  other_user_id: number;
  other_display_name: string;
  created_at: string;
  active: boolean;
  /** Phase B seam: true only when a 1:1 chat/call may exist for this pair. */
  chat_unlocked: boolean;
}

export interface Report {
  id: number;
  target_user_id: number;
  reporter_id: number;
  reason: string;
  evidence_ref: string;
  status: ReportStatus;
  created_at: string;
}

export interface Block {
  id: number;
  user_id: number;
  blocked_user_id: number;
}

export interface AuditEntry {
  id: number;
  actor_id: number;
  action: string;
  target: string;
  detail: string;
  created_at: string;
}

export interface AdminSettings {
  app_name: string;
  environment: string;
  total_users: number;
  total_matches: number;
  open_reports: number;
}

export interface ProfileUpdate {
  display_name?: string;
  age?: number;
  bio?: string;
  prefs?: Prefs;
}

// ---- Phase B: CometChat (see backend/app/routers/chat.py) ----

/** `GET /chat/config` — client bootstrap: App ID + region only, no secrets. */
export interface ChatConfig {
  app_id: string;
  region: string;
  /** false when the backend has no CometChat credentials configured. */
  configured: boolean;
}

/**
 * `POST /chat/token` — the caller's CometChat UID + a per-user auth token to log
 * into the SDK. The UID is derived server-side from the session, never the body,
 * so a caller can only ever mint a token for themselves.
 */
export interface ChatToken {
  uid: string;
  auth_token: string;
  app_id: string;
  region: string;
}
