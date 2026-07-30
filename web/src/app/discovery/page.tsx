"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { DiscoveryCard, LikeKind } from "@/lib/types";
import Avatar from "@/components/Avatar";
import PrefChips from "@/components/PrefChips";
import RequireRole from "@/components/RequireRole";
import { Banner, Empty, PageHead, Spinner } from "@/components/ui";

function DiscoveryInner() {
  const [cards, setCards] = useState<DiscoveryCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [matchName, setMatchName] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setCards(await api.discovery(30));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load deck.");
      setCards([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(card: DiscoveryCard, kind: LikeKind) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.like(card.user_id, kind);
      // Pop the acted card off the top of the deck.
      setCards((prev) => (prev ? prev.filter((c) => c.user_id !== card.user_id) : prev));
      if (res.matched) setMatchName(card.display_name);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (cards === null) return <Spinner />;

  const top = cards[0];

  return (
    <div>
      <PageHead
        title="Discover"
        subtitle="Like the people you're into. A mutual like becomes a match."
      />

      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}

      <div className="deck">
        {top ? (
          <div className="swipe-card" key={top.user_id}>
            <div className="swipe-hero">
              <Avatar name={top.display_name} size={132} seed={top.user_id} />
            </div>
            <div className="swipe-body">
              <div className="spread">
                <h2 style={{ fontSize: 22 }}>
                  {top.display_name}
                  <span className="muted" style={{ fontWeight: 600 }}>
                    {" "}
                    · {top.age}
                  </span>
                </h2>
                <span className="badge badge-gray">
                  {cards.length} in deck
                </span>
              </div>
              <p style={{ margin: "10px 0 12px", color: "var(--ink-700)" }}>
                {top.bio || "No bio yet."}
              </p>
              <PrefChips prefs={top.prefs} />

              <div className="swipe-actions">
                <button
                  className="round-btn pass"
                  onClick={() => act(top, "pass")}
                  disabled={busy}
                  aria-label="Pass"
                  title="Pass"
                >
                  ✕
                </button>
                <button
                  className="round-btn like"
                  onClick={() => act(top, "like")}
                  disabled={busy}
                  aria-label="Like"
                  title="Like"
                >
                  ♥
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="card card-pad">
            <Empty
              icon="🎉"
              title="You're all caught up"
              hint="No more people to review right now. Check back later — or see who you've matched with."
            />
            <div className="row" style={{ justifyContent: "center" }}>
              <Link href="/matches" className="btn btn-outline">
                View matches
              </Link>
              <button className="btn btn-ghost" onClick={() => void load()}>
                Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      {matchName && (
        <div className="match-pop" onClick={() => setMatchName(null)}>
          <div className="inner" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 44 }}>💞</div>
            <h2 style={{ fontSize: 24, marginTop: 6 }}>It's a match!</h2>
            <p className="muted" style={{ marginTop: 4 }}>
              You and {matchName} liked each other.
            </p>
            <div className="stack" style={{ marginTop: 18 }}>
              <Link href="/matches" className="btn btn-primary btn-block">
                Go to matches
              </Link>
              <button
                className="btn btn-ghost btn-block"
                onClick={() => setMatchName(null)}
              >
                Keep swiping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DiscoveryPage() {
  return (
    <RequireRole allow={["member"]}>
      <DiscoveryInner />
    </RequireRole>
  );
}
