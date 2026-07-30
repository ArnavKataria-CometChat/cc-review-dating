"use client";

// Chats inbox route — reachable in ONE tap from every role's dashboard nav.
// Members land on their mutual-match 1:1 threads; staff land on the report
// escalation groups they belong to. Same route, same placement, every role.

import dynamic from "next/dynamic";

import RequireRole from "@/components/RequireRole";
import { Spinner } from "@/components/ui";

// The CometChat SDKs are browser-only — load the inbox client-side.
const ChatInbox = dynamic(() => import("@/lib/cometchat/ChatInbox"), {
  ssr: false,
  loading: () => <Spinner />,
});

export default function ChatsPage() {
  return (
    <RequireRole allow={["member", "moderator", "support", "admin"]}>
      <ChatInbox />
    </RequireRole>
  );
}
