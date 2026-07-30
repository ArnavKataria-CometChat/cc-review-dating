"use client";

import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { AuditEntry } from "@/lib/types";
import RequireRole from "@/components/RequireRole";
import { Banner, Empty, PageHead, Spinner, fmtDate } from "@/components/ui";

function ActionBadge({ action }: { action: string }) {
  const cls = action.startsWith("member.suspend")
    ? "badge-red"
    : action.startsWith("member.warn")
      ? "badge-amber"
      : action.startsWith("staff.")
        ? "badge-rose"
        : "badge-blue";
  return <span className={`badge ${cls}`}>{action}</span>;
}

function AuditInner() {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .adminAudit()
      .then(setEntries)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load audit log.");
        setEntries([]);
      });
  }, []);

  return (
    <div>
      <PageHead
        title="Audit log"
        subtitle="Every privileged action — warns, suspensions, role changes, report status."
      />
      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}
      {entries === null ? (
        <Spinner />
      ) : entries.length === 0 ? (
        <div className="card card-pad">
          <Empty icon="📜" title="No audit entries" />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Action</th>
                <th>Actor</th>
                <th>Target</th>
                <th>Detail</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="muted">{e.id}</td>
                  <td>
                    <ActionBadge action={e.action} />
                  </td>
                  <td className="muted">user #{e.actor_id}</td>
                  <td className="muted">{e.target}</td>
                  <td style={{ whiteSpace: "normal" }}>{e.detail}</td>
                  <td className="muted">{fmtDate(e.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AuditPage() {
  return (
    <RequireRole allow={["admin"]}>
      <AuditInner />
    </RequireRole>
  );
}
