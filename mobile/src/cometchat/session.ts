/**
 * CometChat session lifecycle (Phase B).
 *
 * The mobile client holds **no CometChat secrets**. It bootstraps entirely from
 * the backend:
 *   1. `GET  /chat/config` → App ID + region (client-safe).
 *   2. `POST /chat/token`  → the caller's UID + a per-user **auth token**.
 * We init the Chat + Calls SDKs with the App ID/region and log in with the auth
 * token (never the Auth Key — that stays server-side). The UID is derived from
 * the authenticated session on the backend, so a client can only ever be itself.
 *
 * RBAC + gating is enforced server-side: the backend maps each app user to a
 * CometChat user carrying its role, blocks unmatched/blocked pairs (killing 1:1
 * chat AND calling both directions), and owns the staff-only report-escalation
 * groups. The client just logs in and renders the kit.
 *
 * Module-level guards make init idempotent and serialize concurrent logins
 * (React strict-mode double-mounts, tab remounts, and Fast Refresh all re-fire
 * effects). See cometchat-native-core §1–2.
 */
import { CometChatUIKit } from '@cometchat/chat-uikit-react-native';
import { CometChatCalls } from '@cometchat/calls-sdk-react-native';

import { api } from '../api/client';

let initialized = false;
let loginInFlight: Promise<unknown> | null = null;
/** The UID we currently hold a live CometChat session for (null when logged out). */
let sessionUid: string | null = null;

/** The App ID + region resolved from the backend, cached for the process. */
let cachedConfig: { appId: string; region: string } | null = null;

async function ensureInitialized(): Promise<{ appId: string; region: string }> {
  if (initialized && cachedConfig) return cachedConfig;

  const config = await api.chatConfig();
  if (!config.configured || !config.app_id || !config.region) {
    throw new Error(
      'CometChat is not configured on the server (set COMETCHAT_APP_ID / REGION / REST_API_KEY on the backend).',
    );
  }

  if (!initialized) {
    await CometChatUIKit.init({
      appId: config.app_id,
      region: config.region,
      subscriptionType: 'ALL_USERS',
      // No authKey — the client logs in with a backend-minted auth token.
    });

    // [X1] The WebRTC calling SDK is SEPARATE and is NOT initialized by the chat
    // init — it must be initialized explicitly right after, or calls stay stuck
    // "connecting". This mirrors the kit's own CallingExtension init exactly.
    const callSettings = new CometChatCalls.CallAppSettingsBuilder()
      .setAppId(config.app_id)
      .setRegion(config.region)
      .build();
    await CometChatCalls.init(callSettings);

    initialized = true;
  }

  cachedConfig = { appId: config.app_id, region: config.region };
  return cachedConfig;
}

/**
 * Provision (server-side) + log the current app user into CometChat.
 * Idempotent: a no-op if we already hold a session for the same UID.
 */
export async function startCometChatSession(): Promise<void> {
  await ensureInitialized();

  const { uid, auth_token: authToken } = await api.chatToken();

  // Already logged into the SDK? getLoggedInUser THROWS (NOT_FOUND) on no session.
  const existing = await CometChatUIKit.getLoggedInUser().catch(() => null);
  if (existing) {
    if (existing.getUid() === uid) {
      sessionUid = uid;
      return; // same user — nothing to do
    }
    // A different user is logged in (e.g. account switch) — clear it first.
    await CometChatUIKit.logout().catch(() => undefined);
  }

  // Serialize concurrent logins — a second login() while one is in flight throws.
  if (loginInFlight) {
    await loginInFlight;
    return;
  }
  loginInFlight = CometChatUIKit.login({ authToken });
  try {
    await loginInFlight;
    sessionUid = uid;
  } finally {
    loginInFlight = null;
  }
}

/** Log out of CometChat. Called from the app's sign-out handler. */
export async function endCometChatSession(): Promise<void> {
  try {
    await CometChatUIKit.logout();
  } catch {
    // Best-effort — a failed logout must not block the app's own sign-out.
  } finally {
    sessionUid = null;
  }
}

export function currentSessionUid(): string | null {
  return sessionUid;
}
