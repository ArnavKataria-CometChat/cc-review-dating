"use client";

import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Report, User } from "@/lib/types";
import Avatar from "@/components/Avatar";
import RequireRole from "@/components/RequireRole";
import {
  Banner,
  Empty,
  PageHead,
  ReportStatusBadge,
  RoleBadge,
  Spinner,
  UserStatusBadge,
  fmtDate,
} from "@/components/ui";

function SupportInner() {
  const [queue, setQueue] = useState<Report[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [lookupId, setLookupId] = useState("");
  const [account, setAccount] = useState<User | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);

  useEffect(() => {
    api
      .supportQueue()
      .then(setQueue)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load queue.");
        setQueue([]);
      });
  }, []);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    const id = Number(lookupId);
    if (Number.isNaN(id)) return;
    setLooking(true);
    setLookupError(null);
    setAccount(null);
    try {
      setAccount(await api.supportAccount(id));
    } catch (err) {
      setLookupError(err instanceof ApiError ? err.message : "Lookup failed.");
    } finally {
      setLooking(false);
    }
  }

  return (
    <div>
      <PageHead
        title="Help queue"
        subtitle="Reports under review or escalated — assist members and gather context."
      />

      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 15, marginBottom: 8 }}>Account lookup</h2>
        <p className="tiny muted" style={{ marginBottom: 10 }}>
          Limited view — identity and status only. No swipe history or messages.
        </p>
        <form className="row" onSubmit={lookup}>
          <input
            type="number"
            placeholder="User ID (e.g. 6)"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            style={{ maxWidth: 200 }}
          />
          <button className="btn btn-outline" disabled={looking || !lookupId}>
            {looking ? "Looking…" : "Look up"}
          </button>
        </form>
        {lookupError && (
          <div style={{ marginTop: 12 }}>
            <Banner kind="error">{lookupError}</Banner>
          </div>
        )}
        {account && (
          <div className="list-row" style={{ marginTop: 12, borderBottom: "none" }}>
            <Avatar name={account.name} size={44} seed={account.id} />
            <div style={{ flex: 1 }}>
              <div className="row" style={{ gap: 8 }}>
                <strong>{account.name}</strong>
                <RoleBadge role={account.role} />
                <UserStatusBadge status={account.status} />
              </div>
              <div className="tiny muted">
                {account.email} · user #{account.id}
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}

      {queue === null ? (
        <Spinner />
      ) : queue.length === 0 ? (
        <div className="card card-pad">
          <Empty icon="🎧" title="No open cases" hint="Nothing needs support attention right now." />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Reason</th>
                <th>Target</th>
                <th>Status</th>
                <th>Filed</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((r) => (
                <tr key={r.id}>
                  <td className="muted">{r.id}</td>
                  <td>{r.reason}</td>
                  <td className="muted">user #{r.target_user_id}</td>
                  <td>
                    <ReportStatusBadge status={r.status} />
                  </td>
                  <td className="muted">{fmtDate(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function SupportPage() {
  return (
    <RequireRole allow={["support", "admin"]}>
      <SupportInner />
    </RequireRole>
  );
}
