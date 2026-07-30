// Types mirroring the FastAPI backend contract (../backend/app/schemas.py).

export type Role = "member" | "moderator" | "support" | "admin";
export type UserStatus = "active" | "warned" | "suspended";
export type LikeKind = "like" | "pass";
export type ReportStatus =
  | "open"
  | "reviewing"
  | "escalated"
  | "resolved"
  | "dismissed";

export interface Profile {
  display_name: string;
  age: number;
  bio: string;
  photos: string[];
  prefs: Record<string, unknown>;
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

export interface AuthPayload {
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
  prefs: Record<string, unknown>;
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

// ---- CometChat (Phase B) ----
// The web client never sees the REST API key. The backend returns the
// client-safe App ID + Region and mints a per-user auth token.
export interface ChatConfig {
  app_id: string;
  region: string;
  configured: boolean;
}

export interface ChatSession {
  uid: string;
  auth_token: string;
  app_id: string;
  region: string;
}

export interface DemoInfo {
  app: string;
  status: string;
  docs: string;
  demo_password: string;
  demo_logins: Record<string, string>;
}

export const ROLE_LABELS: Record<Role, string> = {
  member: "Member",
  moderator: "Moderator",
  support: "Support",
  admin: "Admin",
};

// Where each role lands after login. Every role has a real home screen.
export const ROLE_HOME: Record<Role, string> = {
  member: "/discovery",
  moderator: "/moderation",
  support: "/support",
  admin: "/admin",
};
