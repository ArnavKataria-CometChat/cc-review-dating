"use client";

// The one-tap conversation inbox, reachable from every role's dashboard nav.
//
// One surface serves every role because CometChat scopes conversations to the
// logged-in user: a member sees their mutual-match 1:1 threads; a moderator /
// support / admin sees the staff-only report-escalation GROUPS they belong to.
// So this single inbox delivers BOTH conversation kinds the product requires —
// 1:1 (direct) AND group — with chat + voice/video on each.
//
// Call buttons (voice + video) are wired onto BOTH the 1:1 thread header and the
// group header via the header's `auxiliaryButtonView` slot. Match gating is
// enforced by the backend: a block/unmatch blocks the CometChat pair, so a
// revoked pair can neither message nor call; the escalation group is staff-only.
//
// Deep link: /chats?uid=<userId> opens that 1:1 thread directly (used by the
// match screen's Message/Call/Video buttons); /chats?guid=<groupId> opens a
// group thread.

import { useEffect, useState } from "react";
import {
  CometChatConversations,
  CometChatMessageHeader,
  CometChatMessageList,
  CometChatMessageComposer,
  CometChatCallButtons,
} from "@cometchat/chat-uikit-react";
import { CometChat } from "@cometchat/chat-sdk-javascript";

import { useCometChat } from "./provider";
import { logCometChatError } from "./errors";

export default function ChatInbox() {
  const { status, error } = useCometChat();
  const [selectedUser, setSelectedUser] = useState<CometChat.User | undefined>();
  const [selectedGroup, setSelectedGroup] = useState<CometChat.Group | undefined>();
  // On narrow screens we show either the list or the open thread, not both.
  const [showThread, setShowThread] = useState(false);

  function openUser(user: CometChat.User) {
    setSelectedGroup(undefined);
    setSelectedUser(user);
    setShowThread(true);
  }

  function openGroup(group: CometChat.Group) {
    setSelectedUser(undefined);
    setSelectedGroup(group);
    setShowThread(true);
  }

  function backToList() {
    setShowThread(false);
  }

  // Deep-link: resolve ?uid= / ?guid= once the session is ready. Read from the
  // URL directly (client-only) to avoid a useSearchParams Suspense boundary.
  useEffect(() => {
    if (status !== "ready" || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const uid = params.get("uid");
    const guid = params.get("guid");
    if (uid) {
      CometChat.getUser(uid).then(openUser).catch(logCometChatError);
    } else if (guid) {
      CometChat.getGroup(guid).then(openGroup).catch(logCometChatError);
    }
  }, [status]);

  if (status === "connecting") {
    return <div className="chat-state">Connecting to chat…</div>;
  }
  if (status === "unconfigured") {
    return (
      <div className="chat-state">
        Chat isn&apos;t configured on the server yet. Set the CometChat
        credentials in the backend environment to enable messaging and calls.
      </div>
    );
  }
  if (status === "error") {
    return <div className="chat-state chat-state-error">Chat failed to load: {error}</div>;
  }

  const hasSelection = Boolean(selectedUser || selectedGroup);

  return (
    <div className={`chat-shell ${showThread ? "show-thread" : ""}`}>
      <aside className="chat-list">
        <CometChatConversations
          activeConversation={undefined}
          onItemClick={(conversation: CometChat.Conversation) => {
            const entity = conversation.getConversationWith();
            if (entity instanceof CometChat.User) openUser(entity);
            else if (entity instanceof CometChat.Group) openGroup(entity);
          }}
        />
      </aside>

      <section className="chat-thread">
        {!hasSelection && (
          <div className="chat-state">Select a conversation to start chatting.</div>
        )}

        {selectedUser && (
          <>
            <CometChatMessageHeader
              user={selectedUser}
              showBackButton
              onBack={backToList}
              auxiliaryButtonView={<CometChatCallButtons user={selectedUser} />}
            />
            <div className="chat-messages">
              <CometChatMessageList user={selectedUser} hideReplyInThreadOption={true} />
            </div>
            <CometChatMessageComposer user={selectedUser} />
          </>
        )}

        {selectedGroup && (
          <>
            <CometChatMessageHeader
              group={selectedGroup}
              showBackButton
              onBack={backToList}
              auxiliaryButtonView={<CometChatCallButtons group={selectedGroup} />}
            />
            <div className="chat-messages">
              <CometChatMessageList group={selectedGroup} hideReplyInThreadOption={true} />
            </div>
            <CometChatMessageComposer group={selectedGroup} />
          </>
        )}
      </section>
    </div>
  );
}
