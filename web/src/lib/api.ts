// Thin typed client for the FastAPI backend.
//
// The backend uses JWT bearer auth. We keep the token in localStorage (see
// auth-context) and attach it to every request. All calls funnel through
// `request()` so error handling and auth headers stay in one place.

import type {
  AdminSettings,
  AuthPayload,
  AuditEntry,
  Block,
  ChatConfig,
  ChatSession,
  DemoInfo,
  DiscoveryCard,
  LikeKind,
  LikeResult,
  Match,
  Me,
  Profile,
  Report,
  ReportStatus,
  Role,
  User,
} from "./types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

const TOKEN_KEY = "dating.token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  // Skip attaching the bearer token (e.g. login, public meta).
  anonymous?: boolean;
  query?: Record<string, string | number | undefined>;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, anonymous = false, query } = opts;

  let url = `${API_BASE_URL}${path}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (!anonymous) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Cannot reach the API. Is the backend running?");
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const detail =
      (data && typeof data === "object" && "detail" in data
        ? (data as { detail?: unknown }).detail
        : null) ?? res.statusText;
    const message =
      typeof detail === "string" ? detail : JSON.stringify(detail);
    throw new ApiError(res.status, message || `Request failed (${res.status})`);
  }

  return data as T;
}

export const api = {
  // ---- Meta / auth ----
  demoInfo: () => request<DemoInfo>("/", { anonymous: true }),
  login: (email: string, password: string) =>
    request<AuthPayload>("/auth/login", {
      method: "POST",
      body: { email, password },
      anonymous: true,
    }),
  me: () => request<Me>("/users/me"),

  // ---- Member: profile ----
  getProfile: () => request<Profile>("/profile"),
  updateProfile: (patch: Partial<Profile>) =>
    request<Profile>("/profile", { method: "PUT", body: patch }),

  // ---- Member: discovery / likes / matches ----
  discovery: (limit = 20) =>
    request<DiscoveryCard[]>("/discovery", { query: { limit } }),
  like: (toUserId: number, kind: LikeKind) =>
    request<LikeResult>("/likes", {
      method: "POST",
      body: { to_user_id: toUserId, kind },
    }),
  matches: () => request<Match[]>("/matches"),
  match: (id: number) => request<Match>(`/matches/${id}`),
  unmatch: (id: number) =>
    request<void>(`/matches/${id}/unmatch`, { method: "POST" }),

  // ---- Member: safety ----
  report: (targetUserId: number, reason: string, evidenceRef = "") =>
    request<Report>("/reports", {
      method: "POST",
      body: {
        target_user_id: targetUserId,
        reason,
        evidence_ref: evidenceRef,
      },
    }),
  block: (blockedUserId: number) =>
    request<Block>("/blocks", {
      method: "POST",
      body: { blocked_user_id: blockedUserId },
    }),

  // ---- Moderator ----
  moderationReports: (status?: ReportStatus) =>
    request<Report[]>("/moderation/reports", { query: { status } }),
  moderationMember: (id: number) => request<Me>(`/moderation/members/${id}`),
  setReportStatus: (id: number, status: ReportStatus) =>
    request<Report>(`/moderation/reports/${id}`, {
      method: "PATCH",
      body: { status },
    }),
  warnMember: (id: number, reason: string) =>
    request<User>(`/moderation/members/${id}/warn`, {
      method: "POST",
      body: { reason },
    }),
  suspendMember: (id: number, reason: string) =>
    request<User>(`/moderation/members/${id}/suspend`, {
      method: "POST",
      body: { reason },
    }),
  photosPending: () => request<Profile[]>("/moderation/photos/pending"),

  // ---- Support ----
  supportQueue: () => request<Report[]>("/support/queue"),
  supportAccount: (id: number) => request<User>(`/support/accounts/${id}`),

  // ---- Admin ----
  adminSettings: () => request<AdminSettings>("/admin/settings"),
  adminStaff: () => request<User[]>("/admin/staff"),
  changeStaffRole: (id: number, role: Role) =>
    request<User>(`/admin/staff/${id}/role`, {
      method: "PATCH",
      query: { role },
    }),
  adminAudit: () => request<AuditEntry[]>("/admin/audit"),

  // ---- CometChat (Phase B) ----
  // Client-safe bootstrap config (App ID + Region only — never the REST key).
  chatConfig: () => request<ChatConfig>("/chat/config"),
  // Provision the caller's CometChat user (with role) and mint an auth token.
  // UID is derived from the session server-side, so a caller can only mint
  // a token for themselves.
  chatToken: () => request<ChatSession>("/chat/token", { method: "POST" }),
};
