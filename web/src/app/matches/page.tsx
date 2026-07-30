"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Match } from "@/lib/types";
import Avatar from "@/components/Avatar";
import RequireRole from "@/components/RequireRole";
import { Banner, Empty, PageHead, Spinner, fmtDate } from "@/components/ui";

function MatchesInner() {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .matches()
      .then(setMatches)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load matches.");
        setMatches([]);
      });
  }, []);

  if (matches === null) return <Spinner />;

  const active = matches.filter((m) => m.active);
  const inactive = matches.filter((m) => !m.active);

  return (
    <div>
      <PageHead
        title="Matches"
        subtitle="People you both liked. Chat and video dates unlock here in Phase B."
      />

      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}

      {matches.length === 0 ? (
        <div className="card card-pad">
          <Empty
            icon="💞"
            title="No matches yet"
            hint="Head to Discover and start liking people. Mutual likes show up here."
          />
          <div className="row" style={{ justifyContent: "center" }}>
            <Link href="/discovery" className="btn btn-primary">
              Start discovering
            </Link>
          </div>
        </div>
      ) : (
        <div className="stack">
          <div className="card card-pad">
            <div className="list">
              {active.map((m) => (
                <MatchRow key={m.id} m={m} />
              ))}
              {active.length === 0 && (
                <p className="muted small" style={{ padding: "8px 4px" }}>
                  No active matches right now.
                </p>
              )}
            </div>
          </div>

          {inactive.length > 0 && (
            <div>
              <h3 className="small muted" style={{ margin: "6px 4px 8px" }}>
                REVOKED · {inactive.length}
              </h3>
              <div className="card card-pad">
                <div className="list">
                  {inactive.map((m) => (
                    <MatchRow key={m.id} m={m} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MatchRow({ m }: { m: Match }) {
  return (
    <Link href={`/matches/${m.id}`} className="list-row" style={{ cursor: "pointer" }}>
      <Avatar name={m.other_display_name} size={48} seed={m.other_user_id} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row" style={{ gap: 8 }}>
          <strong>{m.other_display_name}</strong>
          {m.chat_unlocked ? (
            <span className="badge badge-green">chat ready</span>
          ) : (
            <span className="badge badge-gray">revoked</span>
          )}
        </div>
        <div className="tiny muted">Matched {fmtDate(m.created_at)}</div>
      </div>
      <span className="muted" style={{ fontSize: 18 }}>
        →
      </span>
    </Link>
  );
}

export default function MatchesPage() {
  return (
    <RequireRole allow={["member"]}>
      <MatchesInner />
    </RequireRole>
  );
}
