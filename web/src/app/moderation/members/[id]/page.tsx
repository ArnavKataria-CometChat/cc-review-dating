"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Me, Report, ReportStatus } from "@/lib/types";
import Avatar from "@/components/Avatar";
import Modal from "@/components/Modal";
import PrefChips from "@/components/PrefChips";
import RequireRole from "@/components/RequireRole";
import {
  Banner,
  PageHead,
  ReportStatusBadge,
  RoleBadge,
  Spinner,
  UserStatusBadge,
  fmtDate,
} from "@/components/ui";

const STATUS_CHOICES: ReportStatus[] = [
  "open",
  "reviewing",
  "escalated",
  "resolved",
  "dismissed",
];

function MemberDetailInner() {
  const params = useParams<{ id: string }>();
  const userId = Number(params.id);

  const [member, setMember] = useState<Me | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [action, setAction] = useState<"warn" | "suspend" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [m, allReports] = await Promise.all([
        api.moderationMember(userId),
        api.moderationReports(),
      ]);
      setMember(m);
      setReports(allReports.filter((r) => r.target_user_id === userId));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
      else setError(err instanceof ApiError ? err.message : "Failed to load member.");
    }
  }, [userId]);

  useEffect(() => {
    if (Number.isNaN(userId)) {
      setNotFound(true);
      return;
    }
    void load();
  }, [userId, load]);

  async function runAction() {
    if (!member || !action) return;
    setBusy(true);
    setError(null);
    try {
      const updated =
        action === "warn"
          ? await api.warnMember(member.id, reason)
          : await api.suspendMember(member.id, reason);
      setMember({ ...member, status: updated.status });
      setNotice(`${member.name} was ${action === "warn" ? "warned" : "suspended"}.`);
      setAction(null);
      setReason("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(report: Report, status: ReportStatus) {
    setError(null);
    try {
      const updated = await api.setReportStatus(report.id, status);
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (status === "escalated") {
        setNotice(
          `Report #${report.id} escalated — Phase B opens a staff-only review group (moderator + support + admin).`,
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update report.");
    }
  }

  if (notFound) {
    return (
      <div className="card card-pad">
        <PageHead title="Member not found" />
        <Link href="/moderation" className="btn btn-outline">
          ← Back to queue
        </Link>
      </div>
    );
  }

  if (!member) return <Spinner />;

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <Link href="/moderation" className="btn btn-ghost btn-sm" style={{ marginBottom: 12 }}>
        ← Queue
      </Link>

      {notice && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="info">{notice}</Banner>
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="row">
          <Avatar name={member.name} size={64} seed={member.id} />
          <div style={{ flex: 1 }}>
            <div className="row" style={{ gap: 8 }}>
              <h1 style={{ fontSize: 22 }}>
                {member.profile?.display_name || member.name}
              </h1>
              <RoleBadge role={member.role} />
              <UserStatusBadge status={member.status} />
            </div>
            <div className="tiny muted">
              {member.email} · user #{member.id}
            </div>
          </div>
        </div>

        {member.profile ? (
          <div style={{ marginTop: 14 }}>
            <p style={{ color: "var(--ink-700)" }}>
              <strong>{member.profile.age}</strong> · {member.profile.bio || "No bio."}
            </p>
            <div style={{ marginTop: 8 }}>
              <PrefChips prefs={member.profile.prefs} />
            </div>
          </div>
        ) : (
          <p className="muted small" style={{ marginTop: 12 }}>
            This account has no dating profile (staff or unset).
          </p>
        )}

        {member.role === "member" && (
          <div className="row" style={{ marginTop: 16 }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                setAction("warn");
                setReason("");
              }}
            >
              ⚠️ Warn
            </button>
            <button
              className="btn btn-danger btn-sm"
              onClick={() => {
                setAction("suspend");
                setReason("");
              }}
            >
              🚫 Suspend
            </button>
          </div>
        )}
      </div>

      <h2 style={{ fontSize: 16, margin: "0 4px 10px" }}>
        Reports against this member · {reports.length}
      </h2>
      {reports.length === 0 ? (
        <div className="card card-pad muted small">No reports on file.</div>
      ) : (
        <div className="stack">
          {reports.map((r) => (
            <div className="card card-pad" key={r.id}>
              <div className="spread">
                <div>
                  <strong>{r.reason}</strong>
                  <div className="tiny muted">
                    Report #{r.id} · from user #{r.reporter_id} · {fmtDate(r.created_at)}
                    {r.evidence_ref && ` · ${r.evidence_ref}`}
                  </div>
                </div>
                <ReportStatusBadge status={r.status} />
              </div>
              <div className="row" style={{ flexWrap: "wrap", marginTop: 12, gap: 6 }}>
                <span className="tiny muted" style={{ marginRight: 4 }}>
                  Set status:
                </span>
                {STATUS_CHOICES.map((s) => (
                  <button
                    key={s}
                    className={`pill ${r.status === s ? "active" : ""}`}
                    onClick={() => setStatus(r, s)}
                    disabled={r.status === s}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {action && (
        <Modal
          title={`${action === "warn" ? "Warn" : "Suspend"} ${member.name}`}
          onClose={() => setAction(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setAction(null)}>
                Cancel
              </button>
              <button
                className={action === "warn" ? "btn btn-primary" : "btn btn-danger"}
                onClick={runAction}
                disabled={busy}
              >
                {busy ? "Working…" : action === "warn" ? "Warn member" : "Suspend member"}
              </button>
            </>
          }
        >
          <label className="field">
            Reason (logged to the audit trail)
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the violation…"
            />
          </label>
        </Modal>
      )}
    </div>
  );
}

export default function MemberDetailPage() {
  return (
    <RequireRole allow={["moderator", "admin"]}>
      <MemberDetailInner />
    </RequireRole>
  );
}
