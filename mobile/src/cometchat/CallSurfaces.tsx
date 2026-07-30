/**
 * App-root call overlays + the call-teardown frame (Phase B, calling).
 *
 * The kit's Incoming / Outgoing / Ongoing call components are NOT auto-mounted by
 * each other — the parent must own the state and render whichever overlay matches
 * (see cometchat-native-calls §1.7). This lives above the navigators so calls
 * ring on any screen. Voice + video, 1:1 AND group, all flow through here.
 *
 * ── Call-teardown frame (MANDATORY) ─────────────────────────────────────────
 * The kit's default call-ended handling is a NO-OP on the *receiving* side: when
 * the REMOTE party ends a 1:1 call, the callee's ongoing-call UI can stay up and
 * the call session is never released — which pins the user server-side so every
 * later call returns "busy". We do NOT assume the SDK handles it. `teardownCall()`
 * fires on BOTH the Chat-SDK `onCallEndedMessageReceived` (the call-status message
 * that reaches the callee/non-initiator) AND the UI-Kit `ccCallEnded` event, and
 * it (a) dismisses the call screen on the callee side, not just the ender's, and
 * (b) clears the local + active call session so the next call connects.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { CometChat } from '@cometchat/chat-sdk-react-native';
import { CometChatCalls } from '@cometchat/calls-sdk-react-native';
import {
  CometChatIncomingCall,
  CometChatOutgoingCall,
  CometChatOngoingCall,
  CometChatUIEventHandler,
} from '@cometchat/chat-uikit-react-native';

const CALL_LISTENER_ID = 'sparkmatch-app-call-listener';

export function CallSurfaces() {
  const [incomingCall, setIncomingCall] = useState<CometChat.Call | null>(null);
  const [outgoingCall, setOutgoingCall] = useState<CometChat.Call | null>(null);
  const [ongoingCall, setOngoingCall] = useState<CometChat.Call | null>(null);

  // Keep a ref so the teardown closure always sees the latest overlay state.
  const anyCallActive = useRef(false);
  anyCallActive.current = Boolean(incomingCall || outgoingCall || ongoingCall);

  // Close the ongoing-call Modal + release the session. CometChatOngoingCall has
  // NO onCallEnded prop and does not emit ccCallEnded, so on end it just shows a
  // terminal "The session has ended." with nothing to dismiss it — leaving the
  // Modal stranded. We wire this into the call-settings OngoingCallListener below
  // (onCallEnded / onCallEndButtonPressed) so the Modal always closes.
  const endOngoingCall = () => {
    setOngoingCall(null);
    try {
      CometChatCalls.endSession();
    } catch {
      /* no active media session */
    }
    try {
      CometChat.clearActiveCall();
    } catch {
      /* no active call */
    }
  };

  useEffect(() => {
    /**
     * The teardown frame. Dismisses every call overlay (callee included) and
     * releases the session so a subsequent call can connect.
     */
    const teardownCall = () => {
      setIncomingCall(null);
      setOutgoingCall(null);
      setOngoingCall(null);
      // Release the WebRTC media session (calls SDK)...
      try {
        CometChatCalls.endSession();
      } catch {
        /* no active media session — safe to ignore */
      }
      // ...and clear the active-call pin the Chat SDK holds server-side. Without
      // this the user stays "busy" and every later call is rejected.
      try {
        CometChat.clearActiveCall();
      } catch {
        /* no active call to clear */
      }
    };

    /**
     * Bridge whoever is in the call into the ONGOING view. This is the piece the
     * CALLER was missing: when the remote answers, the caller must transition from
     * the "Calling..." (outgoing) screen to the ongoing call. Previously
     * `onOutgoingCallAccepted` only did `setOutgoingCall(null)` and the app relied
     * on `ccShowOngoingCall`, which does NOT fire for the caller — so the caller
     * sat on "Calling..." forever while the callee joined a solo session.
     */
    const showOngoing = (call: CometChat.Call) => {
      setIncomingCall(null);
      setOutgoingCall(null);
      setOngoingCall(call);
    };

    // Chat SDK socket — incoming/cancel + the caller's remote-answered signal +
    // the callee-side call-ended message.
    CometChat.addCallListener(
      CALL_LISTENER_ID,
      new CometChat.CallListener({
        onIncomingCallReceived: (call: CometChat.Call) => setIncomingCall(call),
        onIncomingCallCancelled: () => setIncomingCall(null),
        // The CALLER's authoritative "remote answered" signal — mount the ongoing
        // call so the caller actually joins the session (not just dismiss "Calling").
        onOutgoingCallAccepted: (call: CometChat.Call) => showOngoing(call),
        onOutgoingCallRejected: () => setOutgoingCall(null),
        // Fires on BOTH sides when a 1:1 call ends (and when the last remote peer
        // leaves) — this is the signal the kit does NOT act on for the callee.
        onCallEndedMessageReceived: () => teardownCall(),
      }),
    );

    // UI-Kit events fired by the kit's CallButtons / MessageHeader on tap.
    CometChatUIEventHandler.addCallListener(CALL_LISTENER_ID, {
      ccOutgoingCall: ({ call }: { call: CometChat.Call }) => setOutgoingCall(call),
      // Kit-side accept signal — same ongoing transition (belt-and-suspenders with
      // the SDK onOutgoingCallAccepted above; whichever path fires bridges in).
      ccCallAccepted: ({ call }: { call: CometChat.Call }) => showOngoing(call),
      ccShowOngoingCall: ({ call }: { call: CometChat.Call }) => showOngoing(call),
      // Local hang-up path — same teardown so the ender is cleaned up too.
      ccCallEnded: () => teardownCall(),
      ccCallRejected: () => teardownCall(),
    });

    return () => {
      CometChat.removeCallListener(CALL_LISTENER_ID);
      CometChatUIEventHandler.removeCallListener(CALL_LISTENER_ID);
    };
  }, []);

  return (
    <>
      {incomingCall ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {/* No onAccept — let the kit own acceptCall + the ongoing transition (§1.8.c). */}
          <CometChatIncomingCall
            call={incomingCall}
            onDecline={() => setIncomingCall(null)}
            onError={() => setIncomingCall(null)}
          />
        </View>
      ) : null}

      {outgoingCall ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <CometChatOutgoingCall
            call={outgoingCall}
            onEndCallButtonPressed={() => setOutgoingCall(null)}
          />
        </View>
      ) : null}

      {/* Render the ongoing call in a Modal so it sits ABOVE the kit's own
          outgoing-call modal (the message-header CallButtons put up their own
          "Calling..." modal that does not reliably hand off to the ongoing view
          for the caller; without a Modal here the connected call renders BEHIND
          that stuck overlay even though media is already flowing). */}
      <Modal
        visible={!!ongoingCall}
        animationType="fade"
        onRequestClose={() => setOngoingCall(null)}
        statusBarTranslucent
      >
        {ongoingCall ? (
          <View style={StyleSheet.absoluteFill}>
            <CometChatOngoingCall
              sessionID={ongoingCall.getSessionId()}
              callSettingsBuilder={
                new CometChatCalls.CallSettingsBuilder()
                  .setIsAudioOnlyCall(
                    ongoingCall.getType() === CometChat.CALL_TYPE.AUDIO,
                  )
                  // Close the Modal on end / local hang-up — otherwise it strands
                  // on "The session has ended." (CometChatOngoingCall emits no
                  // end event of its own).
                  .setCallEventListener(
                    new CometChatCalls.OngoingCallListener({
                      onCallEnded: () => endOngoingCall(),
                      onCallEndButtonPressed: () => endOngoingCall(),
                    }),
                  ) as unknown as typeof CometChatCalls.CallSettingsBuilder
              }
              onError={() => endOngoingCall()}
            />
          </View>
        ) : null}
      </Modal>
    </>
  );
}
