"use client";

// Small presentational helpers shared across screens.

import type { ReactNode } from "react";
import type { ReportStatus, Role, UserStatus } from "@/lib/types";

export function Spinner() {
  return (
    <div className="center-screen">
      <div className="spinner" />
    </div>
  );
}

export function Banner({
  kind = "info",
  children,
}: {
  kind?: "info" | "error" | "success";
  children: ReactNode;
}) {
  return <div className={`banner banner-${kind}`}>{children}</div>;
}

export function Empty({
  icon = "✨",
  title,
  hint,
}: {
  icon?: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="empty">
      <div className="big">{icon}</div>
      <div style={{ fontWeight: 700, color: "var(--ink-700)" }}>{title}</div>
      {hint && <div className="small" style={{ marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

export function PageHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-head spread">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const REPORT_BADGE: Record<ReportStatus, string> = {
  open: "badge-blue",
  reviewing: "badge-amber",
  escalated: "badge-red",
  resolved: "badge-green",
  dismissed: "badge-gray",
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return <span className={`badge ${REPORT_BADGE[status]}`}>{status}</span>;
}

const USER_BADGE: Record<UserStatus, string> = {
  active: "badge-green",
  warned: "badge-amber",
  suspended: "badge-red",
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <span className={`badge ${USER_BADGE[status]}`}>{status}</span>;
}

const ROLE_BADGE: Record<Role, string> = {
  member: "badge-gray",
  moderator: "badge-blue",
  support: "badge-amber",
  admin: "badge-rose",
};

export function RoleBadge({ role }: { role: Role }) {
  return <span className={`badge ${ROLE_BADGE[role]}`}>{role}</span>;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
