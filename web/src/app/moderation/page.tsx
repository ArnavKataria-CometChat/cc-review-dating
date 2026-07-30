"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Report, ReportStatus } from "@/lib/types";
import RequireRole from "@/components/RequireRole";
import {
  Banner,
  Empty,
  PageHead,
  ReportStatusBadge,
  Spinner,
  fmtDate,
} from "@/components/ui";

const FILTERS: { label: string; value: ReportStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "Reviewing", value: "reviewing" },
  { label: "Escalated", value: "escalated" },
  { label: "Resolved", value: "resolved" },
  { label: "Dismissed", value: "dismissed" },
];

function ModerationInner() {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [filter, setFilter] = useState<ReportStatus | "all">("all");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (f: ReportStatus | "all") => {
    setReports(null);
    setError(null);
    try {
      const data = await api.moderationReports(f === "all" ? undefined : f);
      setReports(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load reports.");
      setReports([]);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  return (
    <div>
      <PageHead
        title="Report queue"
        subtitle="Reported members and content. Review, then warn, suspend, or escalate."
      />

      <div className="row" style={{ flexWrap: "wrap", marginBottom: 16 }}>
        {FILTERS.map((f) => (
          <button
            key={f.value}
            className={`pill ${filter === f.value ? "active" : ""}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}

      {reports === null ? (
        <Spinner />
      ) : reports.length === 0 ? (
        <div className="card card-pad">
          <Empty icon="✅" title="Queue is clear" hint="No reports match this filter." />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Reason</th>
                <th>Target</th>
                <th>Reporter</th>
                <th>Status</th>
                <th>Filed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="muted">{r.id}</td>
                  <td>
                    <strong>{r.reason}</strong>
                    {r.evidence_ref && (
                      <div className="tiny muted">{r.evidence_ref}</div>
                    )}
                  </td>
                  <td>
                    <Link
                      href={`/moderation/members/${r.target_user_id}`}
                      style={{ color: "var(--rose-600)", fontWeight: 600 }}
                    >
                      user #{r.target_user_id}
                    </Link>
                  </td>
                  <td className="muted">user #{r.reporter_id}</td>
                  <td>
                    <ReportStatusBadge status={r.status} />
                  </td>
                  <td className="muted">{fmtDate(r.created_at)}</td>
                  <td>
                    <Link
                      href={`/moderation/members/${r.target_user_id}`}
                      className="btn btn-outline btn-sm"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ModerationPage() {
  return (
    <RequireRole allow={["moderator", "admin"]}>
      <ModerationInner />
    </RequireRole>
  );
}
