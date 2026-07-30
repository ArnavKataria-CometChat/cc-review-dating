"use client";

import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Role, User } from "@/lib/types";
import Avatar from "@/components/Avatar";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/lib/auth-context";
import { Banner, PageHead, RoleBadge, Spinner } from "@/components/ui";

const STAFF_ROLES: Role[] = ["moderator", "support", "admin"];

function StaffInner() {
  const { user: me } = useAuth();
  const [staff, setStaff] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    api
      .adminStaff()
      .then(setStaff)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load staff.");
        setStaff([]);
      });
  }, []);

  async function changeRole(u: User, role: Role) {
    if (role === u.role) return;
    setSavingId(u.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.changeStaffRole(u.id, role);
      setStaff((prev) => (prev ? prev.map((s) => (s.id === u.id ? updated : s)) : prev));
      setNotice(`${u.name} is now ${role}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change role.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <PageHead
        title="Staff management"
        subtitle="Promote or reassign moderators, support, and admins."
      />

      {notice && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="success">{notice}</Banner>
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}

      {staff === null ? (
        <Spinner />
      ) : (
        <div className="stack">
          {staff.map((u) => (
            <div className="card card-pad" key={u.id}>
              <div className="spread" style={{ flexWrap: "wrap", gap: 12 }}>
                <div className="row">
                  <Avatar name={u.name} size={44} seed={u.id} />
                  <div>
                    <div className="row" style={{ gap: 8 }}>
                      <strong>{u.name}</strong>
                      <RoleBadge role={u.role} />
                      {me?.id === u.id && <span className="badge badge-gray">you</span>}
                    </div>
                    <div className="tiny muted">
                      {u.email} · user #{u.id}
                    </div>
                  </div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {STAFF_ROLES.map((r) => (
                    <button
                      key={r}
                      className={`pill ${u.role === r ? "active" : ""}`}
                      onClick={() => changeRole(u, r)}
                      disabled={savingId === u.id || u.role === r}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function StaffPage() {
  return (
    <RequireRole allow={["admin"]}>
      <StaffInner />
    </RequireRole>
  );
}
