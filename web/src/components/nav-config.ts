// Primary navigation, per role. The member nav intentionally reserves a
// "Chats" slot (disabled, marked "soon") so the Phase-B CometChat tab drops in
// as a one-tap entry without reshaping the shell.

import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  // Rendered but not navigable — a reserved seam for a future feature.
  soon?: boolean;
}

export const NAV: Record<Role, NavItem[]> = {
  member: [
    { href: "/discovery", label: "Discover", icon: "🔥" },
    { href: "/matches", label: "Matches", icon: "💞" },
    // Phase B: mutual-match-gated CometChat 1:1 chat + video date.
    { href: "/chats", label: "Chats", icon: "💬", soon: true },
    { href: "/profile", label: "Profile", icon: "👤" },
  ],
  moderator: [
    { href: "/moderation", label: "Reports", icon: "🚩" },
    { href: "/moderation/photos", label: "Photos", icon: "🖼️" },
    // Phase B: per-report staff-only escalation group (chat + call).
    { href: "/moderation/escalations", label: "Escalations", icon: "🛟", soon: true },
  ],
  support: [
    { href: "/support", label: "Help Queue", icon: "🎧" },
    // Phase B: read context of an escalated report's staff group.
    { href: "/support/escalations", label: "Escalations", icon: "🛟", soon: true },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: "⚙️" },
    { href: "/admin/staff", label: "Staff", icon: "🛡️" },
    { href: "/admin/audit", label: "Audit", icon: "📜" },
  ],
};
