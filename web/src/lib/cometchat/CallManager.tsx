"use client";

// App-wide calling surface — the FULL 1:1 / group call lifecycle: incoming ring,
// the ONGOING (connected) call, and teardown.
//
// `<CometChatIncomingCall />` is mounted ONCE here, above the route boundary, so
// an inbound "video date" rings on whatever screen the member is on — not only
// while they're sitting on /chats (mounting it inside a route is the canonical
// "calls don't ring" web bug). It renders nothing when no call is active.
//
// ── CALLER/CALLEE → ONGOING transition (the piece that was missing) ──────────
// The kit's IncomingCall handles the *ring* and the call buttons place the
// *outgoing* "Calling…" screen, but NEITHER mounts the ongoing (connected) call.
// Without an explicit `CometChatOngoingCall`, when a member places a call and the
// match ACCEPTS, the caller has nothing to transition into — it sits on
// "Calling…" until it times out as "unanswered" (and the group call only worked
// because each participant *joins* the ongoing call independently).
// `CometChatCallEvents.ccCallAccepted` fires on BOTH sides the moment a call
// connects (the caller when the remote answers, the callee when they accept), so
// we mount `<CometChatOngoingCall>` for that session and both parties join it.
//
// ── CALL-TEARDOWN FRAME (mandatory when calling is in scope) ─────────────────
// The kit's default call-ended handling is frequently a NO-OP on the RECEIVING
// side: when the REMOTE party ends a 1:1 call (or the last remote peer leaves a
// group call), the callee's session can stay pinned server-side, making every
// later call return "busy". So we dismiss the ongoing UI and hard-release the
// session on every end/reject/cancel signal:
//   * Chat SDK `onCallEndedMessageReceived` — the callee's remote-end message.
//   * Kit `CometChatCallEvents.ccCallEnded` / `ccCallRejected`.
// releaseActiveCall() = `CometChatCalls.leaveSession()` (drop the WebRTC media
// session) + `CometChat.clearActiveCall()` (drop the server-side active call).
// Both are safe / idempotent when nothing is active.

import { useEffect, useState } from "react";
import {
  CometChatIncomingCall,
  CometChatOngoingCall,
  CometChatCallEvents,
  CometChatUIKitCalls,
} from "@cometchat/chat-uikit-react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { CometChatCalls } from "@cometchat/calls-sdk-javascript";

const CALL_LISTENER_ID = "kindred-call-teardown";

interface OngoingSession {
  sessionId: string;
  audioOnly: boolean;
}

function releaseActiveCall(reason: string): void {
  // Order matters: drop the media session first, then clear the signaling-side
  // active call. Wrapped defensively — either may already be released.
  try {
    CometChatCalls.leaveSession();
  } catch {
    /* no active media session — fine */
  }
  try {
    CometChat.clearActiveCall();
  } catch {
    /* no active call recorded — fine */
  }
  if (process.env.NODE_ENV !== "production") {
    console.debug(`[Kindred] call teardown fired (${reason})`);
  }
}

export default function CallManager() {
  const [ongoing, setOngoing] = useState<OngoingSession | null>(null);

  useEffect(() => {
    // 1. CONNECT — the missing transition. ccCallAccepted fires on the CALLER
    //    when the remote answers AND on the CALLEE when they accept, so this one
    //    handler bridges both sides into the shared session.
    const acceptedSub = CometChatCallEvents.ccCallAccepted.subscribe((call: CometChat.Call) => {
      const sessionId = call?.getSessionId?.();
      if (sessionId) {
        setOngoing({
          sessionId,
          audioOnly: call.getType?.() === CometChat.CALL_TYPE.AUDIO,
        });
      }
    });

    // 2. END / REJECT — dismiss the ongoing UI and release the session so the
    //    NEXT call connects instead of returning busy.
    const dismiss = (reason: string) => {
      setOngoing(null);
      releaseActiveCall(reason);
    };
    const endedSub = CometChatCallEvents.ccCallEnded.subscribe(() => dismiss("ccCallEnded"));
    const rejectedSub = CometChatCallEvents.ccCallRejected.subscribe(() => dismiss("ccCallRejected"));

    // 3. Chat SDK socket signals for the ring/remote-end paths the kit events
    //    don't always surface to the callee.
    CometChat.addCallListener(
      CALL_LISTENER_ID,
      new CometChat.CallListener({
        onCallEndedMessageReceived: () => dismiss("onCallEndedMessageReceived"),
        onOutgoingCallRejected: () => dismiss("onOutgoingCallRejected"),
        onIncomingCallCancelled: () => dismiss("onIncomingCallCancelled"),
      }),
    );

    return () => {
      CometChat.removeCallListener(CALL_LISTENER_ID);
      acceptedSub.unsubscribe();
      endedSub.unsubscribe();
      rejectedSub.unsubscribe();
    };
  }, []);

  return (
    <>
      <CometChatIncomingCall />
      {ongoing ? (
        <CometChatOngoingCall
          sessionID={ongoing.sessionId}
          callSettingsBuilder={
            new CometChatCalls.CallSettingsBuilder().setIsAudioOnlyCall(
              ongoing.audioOnly,
            ) as unknown as typeof CometChatUIKitCalls.CallSettings
          }
        />
      ) : null}
    </>
  );
}
