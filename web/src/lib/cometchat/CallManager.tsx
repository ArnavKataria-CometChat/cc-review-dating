"use client";

// App-wide calling surface + callee-side call teardown.
//
// `<CometChatIncomingCall />` is mounted ONCE here, above the route boundary, so
// an inbound "video date" rings on whatever screen the member is on — not only
// while they're sitting on /chats (mounting it inside a route is the canonical
// "calls don't ring" web bug). It renders nothing when no call is active and
// drives the incoming → ongoing → ended flow itself.
//
// CALL-TEARDOWN FRAME (mandatory when calling is in scope)
// --------------------------------------------------------
// The kit's default call-ended handling is frequently a NO-OP on the RECEIVING
// side: when the REMOTE party ends a 1:1 call (or the last remote peer leaves a
// group call), the callee's session can stay pinned server-side. An unreleased
// session makes every later call return "busy" permanently. So we register an
// EXPLICIT teardown that fires on the callee too and hard-releases the session:
//
//   * Chat SDK `CometChat.CallListener.onCallEndedMessageReceived` — the
//     call-status message the callee receives when the remote ends the call.
//     (Also onOutgoingCallRejected / onIncomingCallCancelled for the ring phase.)
//   * Kit `CometChatCallEvents.ccCallEnded` / `ccCallRejected` — the UI Kit's
//     own end/reject signals, whichever fires first.
//
// On any of them we `CometChatCalls.leaveSession()` (release the WebRTC media
// session) and `CometChat.clearActiveCall()` (release the server-side active
// call) so the NEXT call connects instead of returning busy. Both are safe /
// idempotent to call when nothing is active.

import { useEffect } from "react";
import { CometChatIncomingCall, CometChatCallEvents } from "@cometchat/chat-uikit-react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { CometChatCalls } from "@cometchat/calls-sdk-javascript";

const CALL_LISTENER_ID = "kindred-call-teardown";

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
  useEffect(() => {
    // 1. Chat SDK call listener — this is the CALLEE's remote-end signal.
    CometChat.addCallListener(
      CALL_LISTENER_ID,
      new CometChat.CallListener({
        onCallEndedMessageReceived: () => releaseActiveCall("onCallEndedMessageReceived"),
        onOutgoingCallRejected: () => releaseActiveCall("onOutgoingCallRejected"),
        onIncomingCallCancelled: () => releaseActiveCall("onIncomingCallCancelled"),
      }),
    );

    // 2. UI Kit call events — end / reject, whichever the kit emits first.
    const endedSub = CometChatCallEvents.ccCallEnded.subscribe(() =>
      releaseActiveCall("ccCallEnded"),
    );
    const rejectedSub = CometChatCallEvents.ccCallRejected.subscribe(() =>
      releaseActiveCall("ccCallRejected"),
    );

    return () => {
      CometChat.removeCallListener(CALL_LISTENER_ID);
      endedSub.unsubscribe();
      rejectedSub.unsubscribe();
    };
  }, []);

  return <CometChatIncomingCall />;
}
