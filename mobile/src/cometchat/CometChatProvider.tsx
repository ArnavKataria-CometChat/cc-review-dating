/**
 * Bridges the app's auth session into CometChat.
 *
 * Mounted (in RootNavigator) only once an app user is signed in — it needs the
 * app JWT to call `/chat/token`. On mount it inits the SDKs + logs the user into
 * CometChat with a backend-minted token; on sign-out (unmount / user change) it
 * logs out. Children render immediately; chat screens gate their own UI on
 * `useCometChat().ready`. Call overlays mount here (above the navigators) so an
 * incoming call rings on any screen.
 */
import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { CallSurfaces } from './CallSurfaces';
import { startCometChatSession, endCometChatSession } from './session';

interface CometChatContextValue {
  ready: boolean;
  error: string | null;
}

const CometChatContext = createContext<CometChatContextValue>({ ready: false, error: null });

export const useCometChat = () => useContext(CometChatContext);

export function CometChatProvider({
  userId,
  children,
}: {
  /** App user id — keys the effect so a re-login re-provisions the session. */
  userId: number;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError(null);

    startCometChatSession()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((e: unknown) => {
        // SDK errors are often plain objects — surface the readable message.
        if (!cancelled) setError(e instanceof Error ? e.message : JSON.stringify(e));
      });

    return () => {
      cancelled = true;
      // On sign-out / account switch, drop the CometChat session too.
      void endCometChatSession();
    };
  }, [userId]);

  return (
    <CometChatContext.Provider value={{ ready, error }}>
      {children}
      {ready ? <CallSurfaces /> : null}
    </CometChatContext.Provider>
  );
}
