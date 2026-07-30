// Primary navigation, per role. Every role gets the SAME "Chats" entry pointing
// at /chats — a one-tap conversation inbox on the dashboard's main nav. Members
// see their mutual-match 1:1 threads there; moderator/support/admin see the
// staff-only report-escalation groups they belong to (CometChat scopes each
// user's conversations for us).

import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  // Rendered but not navigable — a reserved seam for a future feature.
  soon?: boolean;
}

// Same label, icon, and destination for every role — consistent placement.
const CHATS: NavItem = { href: "/chats", label: "Chats", icon: "💬" };

export const NAV: Record<Role, NavItem[]> = {
  member: [
    { href: "/discovery", label: "Discover", icon: "🔥" },
    { href: "/matches", label: "Matches", icon: "💞" },
    // Phase B: mutual-match-gated CometChat 1:1 chat + video date.
    CHATS,
    { href: "/profile", label: "Profile", icon: "👤" },
  ],
  moderator: [
    { href: "/moderation", label: "Reports", icon: "🚩" },
    { href: "/moderation/photos", label: "Photos", icon: "🖼️" },
    // Phase B: per-report staff-only escalation group (chat + call).
    CHATS,
  ],
  support: [
    { href: "/support", label: "Help Queue", icon: "🎧" },
    // Phase B: read/confer in an escalated report's staff group.
    CHATS,
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: "⚙️" },
    { href: "/admin/staff", label: "Staff", icon: "🛡️" },
    { href: "/admin/audit", label: "Audit", icon: "📜" },
    // Phase B: staff-only escalation groups (chat + call).
    CHATS,
  ],
};
