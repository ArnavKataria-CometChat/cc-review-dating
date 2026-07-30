"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { AdminSettings } from "@/lib/types";
import RequireRole from "@/components/RequireRole";
import { Banner, PageHead, Spinner } from "@/components/ui";

function AdminInner() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .adminSettings()
      .then(setSettings)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load settings."),
      );
  }, []);

  if (error) return <Banner kind="error">{error}</Banner>;
  if (!settings) return <Spinner />;

  return (
    <div>
      <PageHead title="Platform overview" subtitle="Health, settings, and quick links." />

      <div
        className="grid"
        style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", marginBottom: 20 }}
      >
        <div className="card stat">
          <div className="n">{settings.total_users}</div>
          <div className="l">Total users</div>
        </div>
        <div className="card stat">
          <div className="n">{settings.total_matches}</div>
          <div className="l">Total matches</div>
        </div>
        <div className="card stat">
          <div className="n" style={{ color: settings.open_reports ? "var(--red-500)" : undefined }}>
            {settings.open_reports}
          </div>
          <div className="l">Open reports</div>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Settings</h2>
        <div className="spread" style={{ padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
          <span className="muted">App name</span>
          <strong>{settings.app_name}</strong>
        </div>
        <div className="spread" style={{ padding: "8px 0" }}>
          <span className="muted">Environment</span>
          <span className="badge badge-blue">{settings.environment}</span>
        </div>
      </div>

      <div className="row" style={{ flexWrap: "wrap" }}>
        <Link href="/admin/staff" className="btn btn-outline">
          🛡️ Manage staff
        </Link>
        <Link href="/admin/audit" className="btn btn-outline">
          📜 View audit log
        </Link>
        <Link href="/moderation" className="btn btn-outline">
          🚩 Report queue
        </Link>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <RequireRole allow={["admin"]}>
      <AdminInner />
    </RequireRole>
  );
}
