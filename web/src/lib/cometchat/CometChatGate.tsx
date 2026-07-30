"use client";

// Mounts the CometChat provider across the whole authenticated app so incoming
// "video date" calls ring on every screen (not just /chats).
//
// Two safety gates:
//   * SSR — the CometChat SDKs touch `window` at module load, so the provider is
//     pulled in via next/dynamic({ ssr: false }); it only ever evaluates in the
//     browser. This file itself imports nothing from the kit.
//   * Auth — the provider needs the app JWT to fetch a chat token, so we only
//     mount it once a user is signed in. Logged-out routes (e.g. /login) render
//     with zero CometChat overhead.

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth-context";

const CometChatProvider = dynamic(
  () => import("./provider").then((m) => m.CometChatProvider),
  { ssr: false },
);

export default function CometChatGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!user) return <>{children}</>;

  return <CometChatProvider>{children}</CometChatProvider>;
}
