"use client";

// CometChat provider — production auth, dual-SDK (chat + calls).
//
// The web client holds NO CometChat secrets. It asks the backend for a session
// (POST /chat/token), which provisions the caller's CometChat user (with RBAC
// role) and returns App ID + Region + a per-user auth token. We init the Chat
// UI Kit + Calls SDK with those, then log in with the token.
//
// This provider wraps the WHOLE authenticated app (see CometChatGate), so it is
// deliberately NON-BLOCKING: it always renders {children} and never gates the
// app on chat readiness. Chat surfaces read `useCometChat()` to know whether the
// session is ready; everything else (discovery, matches, admin…) is unaffected
// if CometChat is unconfigured or offline. When ready it also mounts the
// app-wide calling surface + teardown (CallManager).

import "@cometchat/chat-uikit-react/css-variables.css";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { CometChatUIKit, UIKitSettingsBuilder } from "@cometchat/chat-uikit-react";
import { CometChatCalls } from "@cometchat/calls-sdk-javascript";

import { api, ApiError } from "@/lib/api";
import { formatCometChatError, logCometChatError } from "./errors";
import CallManager from "./CallManager";

type ChatStatus = "connecting" | "ready" | "unconfigured" | "error";

interface CometChatContextValue {
  status: ChatStatus;
  uid: string | null;
  error: string | null;
}

const CometChatContext = createContext<CometChatContextValue>({
  status: "connecting",
  uid: null,
  error: null,
});

export const useCometChat = () => useContext(CometChatContext);

// Module-level guards: shared across mounts so React StrictMode's double effect
// (and route re-renders) never init or log in twice. Both are cached PROMISES,
// not booleans, so a second mount awaits the first mount's in-flight work
// instead of racing past a half-finished init straight into login.
let initPromise: Promise<void> | null = null;
let loginInFlight: Promise<unknown> | null = null;

// Init the Chat UI Kit AND the Calls (WebRTC) SDK. The calling SDK is separate
// and is NOT initialized by the chat init — skip it and call buttons render but
// calls never connect.
async function ensureInitialized(appId: string, region: string): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const settings = new UIKitSettingsBuilder()
      .setAppId(appId) // App ID + Region only — NO auth key; login is token-based.
      .setRegion(region)
      .subscribePresenceForAllUsers()
      .build();
    await CometChatUIKit.init(settings);
    await CometChatCalls.init(
      new CometChatCalls.CallAppSettingsBuilder()
        .setAppId(appId)
        .setRegion(region)
        .build(),
    );
  })();
  return initPromise;
}

async function ensureLoggedIn(uid: string, authToken: string): Promise<void> {
  const existing = await CometChatUIKit.getLoggedinUser();
  if (existing && existing.getUid?.() === uid) return;
  // A different user is cached (account switch) — log them out first, else
  // loginWithAuthToken silently no-ops against the stale session.
  if (existing) await CometChatUIKit.logout();
  if (loginInFlight) {
    await loginInFlight;
    return;
  }
  loginInFlight = CometChatUIKit.loginWithAuthToken(authToken);
  try {
    await loginInFlight;
  } finally {
    loginInFlight = null;
  }
}

export function CometChatProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ChatStatus>("connecting");
  const [uid, setUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function setup() {
      try {
        // 1. Ask the backend for a session (App ID + Region + auth token).
        const session = await api.chatToken();
        // 2. Init the chat + calls SDKs (once, shared across mounts).
        await ensureInitialized(session.app_id, session.region);
        // 3. Log in with the backend-minted token.
        await ensureLoggedIn(session.uid, session.auth_token);

        if (cancelled) return;
        setUid(session.uid);
        setStatus("ready");
      } catch (e) {
        if (cancelled) return;
        // 503 from /chat/token => backend has no CometChat credentials. Treat
        // as "unconfigured" (a soft, expected state) rather than a hard error.
        if (e instanceof ApiError && e.status === 503) {
          setStatus("unconfigured");
          return;
        }
        logCometChatError(e);
        setError(formatCometChatError(e));
        setStatus("error");
      }
    }

    void setup();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <CometChatContext.Provider value={{ status, uid, error }}>
      {status === "ready" && <CallManager />}
      {children}
    </CometChatContext.Provider>
  );
}
