/**
 * Thin typed REST client over the FastAPI backend.
 *
 * - Bearer token is injected from a module-level holder set by the auth layer.
 * - Non-2xx responses throw `ApiError` (carrying status + server detail).
 * - A registered `onUnauthorized` hook lets the auth layer force a logout on 401.
 */
import { API_URL } from '../config';
import type {
  AdminSettings,
  AuditEntry,
  Block,
  ChatConfig,
  ChatToken,
  DiscoveryCard,
  LikeKind,
  LikeResult,
  Match,
  Me,
  Profile,
  ProfileUpdate,
  Report,
  ReportStatus,
  Role,
  TokenResponse,
  User,
} from './types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, `Cannot reach the server at ${API_URL}. Is the backend running?`);
  }

  if (res.status === 401 && onUnauthorized) onUnauthorized();

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    const detail =
      (data && typeof data === 'object' && 'detail' in data
        ? String((data as { detail: unknown }).detail)
        : null) || `Request failed (${res.status})`;
    throw new ApiError(res.status, detail);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The typed surface of the backend. One method per documented endpoint. */
export const api = {
  // ---- Auth / self ----
  login: (email: string, password: string) =>
    request<TokenResponse>('POST', '/auth/login', { email, password }),
  me: () => request<Me>('GET', '/users/me'),

  // ---- Member: profile ----
  getProfile: () => request<Profile>('GET', '/profile'),
  updateProfile: (patch: ProfileUpdate) => request<Profile>('PUT', '/profile', patch),

  // ---- Member: discovery / likes / matches ----
  discovery: (limit = 20) => request<DiscoveryCard[]>('GET', `/discovery?limit=${limit}`),
  like: (toUserId: number, kind: LikeKind) =>
    request<LikeResult>('POST', '/likes', { to_user_id: toUserId, kind }),
  matches: () => request<Match[]>('GET', '/matches'),
  match: (id: number) => request<Match>('GET', `/matches/${id}`),
  unmatch: (id: number) => request<void>('POST', `/matches/${id}/unmatch`),

  // ---- Member: safety ----
  report: (targetUserId: number, reason: string, evidenceRef = '') =>
    request<Report>('POST', '/reports', {
      target_user_id: targetUserId,
      reason,
      evidence_ref: evidenceRef,
    }),
  block: (blockedUserId: number) =>
    request<Block>('POST', '/blocks', { blocked_user_id: blockedUserId }),

  // ---- Moderator ----
  moderationReports: (status?: ReportStatus) =>
    request<Report[]>('GET', `/moderation/reports${status ? `?status=${status}` : ''}`),
  moderationMember: (userId: number) => request<Me>('GET', `/moderation/members/${userId}`),
  setReportStatus: (reportId: number, status: ReportStatus) =>
    request<Report>('PATCH', `/moderation/reports/${reportId}`, { status }),
  warnMember: (userId: number, reason: string) =>
    request<User>('POST', `/moderation/members/${userId}/warn`, { reason }),
  suspendMember: (userId: number, reason: string) =>
    request<User>('POST', `/moderation/members/${userId}/suspend`, { reason }),
  photosPending: () => request<Profile[]>('GET', '/moderation/photos/pending'),

  // ---- Support ----
  supportQueue: () => request<Report[]>('GET', '/support/queue'),
  supportAccount: (userId: number) => request<User>('GET', `/support/accounts/${userId}`),

  // ---- Admin ----
  adminSettings: () => request<AdminSettings>('GET', '/admin/settings'),
  adminStaff: () => request<User[]>('GET', '/admin/staff'),
  changeStaffRole: (userId: number, role: Role) =>
    request<User>('PATCH', `/admin/staff/${userId}/role?role=${role}`),
  adminAudit: () => request<AuditEntry[]>('GET', '/admin/audit'),

  // ---- Phase B: CometChat session (any role) ----
  chatConfig: () => request<ChatConfig>('GET', '/chat/config'),
  chatToken: () => request<ChatToken>('POST', '/chat/token'),

  // ---- Meta ----
  root: () =>
    request<{
      app: string;
      demo_password: string;
      demo_logins: Record<string, string>;
    }>('GET', '/'),
};
