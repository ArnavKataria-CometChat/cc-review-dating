"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Match } from "@/lib/types";
import Avatar from "@/components/Avatar";
import Modal from "@/components/Modal";
import RequireRole from "@/components/RequireRole";
import { Banner, PageHead, Spinner, fmtDate } from "@/components/ui";

const REPORT_REASONS = [
  "Inappropriate photos",
  "Harassment or bullying",
  "Spam or scam",
  "Fake profile",
  "Offensive language",
  "Other",
];

function MatchDetailInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const matchId = Number(params.id);

  const [match, setMatch] = useState<Match | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [showBlock, setShowBlock] = useState(false);
  const [showUnmatch, setShowUnmatch] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Number.isNaN(matchId)) {
      setNotFound(true);
      return;
    }
    api
      .match(matchId)
      .then(setMatch)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(err instanceof ApiError ? err.message : "Failed to load match.");
      });
  }, [matchId]);

  async function submitReport() {
    if (!match) return;
    setBusy(true);
    setError(null);
    try {
      await api.report(match.other_user_id, reason);
      setShowReport(false);
      setNotice(`Report filed against ${match.other_display_name}. Our team will review it.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to file report.");
    } finally {
      setBusy(false);
    }
  }

  async function submitBlock() {
    if (!match) return;
    setBusy(true);
    setError(null);
    try {
      await api.block(match.other_user_id);
      router.replace("/matches");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to block.");
      setBusy(false);
    }
  }

  async function submitUnmatch() {
    if (!match) return;
    setBusy(true);
    setError(null);
    try {
      await api.unmatch(match.id);
      router.replace("/matches");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to unmatch.");
      setBusy(false);
    }
  }

  if (notFound) {
    return (
      <div className="card card-pad">
        <PageHead title="Match not found" />
        <p className="muted">This match doesn't exist or isn't yours.</p>
        <Link href="/matches" className="btn btn-outline" style={{ marginTop: 12 }}>
          ← Back to matches
        </Link>
      </div>
    );
  }

  if (!match) return <Spinner />;

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <Link href="/matches" className="btn btn-ghost btn-sm" style={{ marginBottom: 12 }}>
        ← Matches
      </Link>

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

      <div className="card">
        <div
          className="swipe-hero"
          style={{ borderRadius: "var(--radius) var(--radius) 0 0", height: 220 }}
        >
          <Avatar name={match.other_display_name} size={120} seed={match.other_user_id} />
        </div>
        <div className="card-pad">
          <div className="spread">
            <h1 style={{ fontSize: 24 }}>{match.other_display_name}</h1>
            {match.active ? (
              <span className="badge badge-green">active match</span>
            ) : (
              <span className="badge badge-red">revoked</span>
            )}
          </div>
          <p className="muted small" style={{ marginTop: 4 }}>
            Matched {fmtDate(match.created_at)}
          </p>

          {/* Chat + video-date, gated on the SAME match check the backend
              exposes via `chat_unlocked`. Opens the CometChat thread where the
              voice/video call buttons live (a block/unmatch revokes both). */}
          <div className="chat-seam">
            <div className="spread">
              <div>
                <strong>Chat & Video date</strong>
                <div className="tiny muted">
                  {match.chat_unlocked
                    ? "Unlocked by your mutual match. Voice & video calls live in the chat header."
                    : "Locked — a block or unmatch revoked this conversation."}
                </div>
              </div>
              {match.chat_unlocked ? (
                <span className="badge badge-green">chat ready</span>
              ) : (
                <span className="badge badge-red">revoked</span>
              )}
            </div>
            {match.chat_unlocked ? (
              <div className="row" style={{ marginTop: 12 }}>
                <Link
                  href={`/chats?uid=${match.other_user_id}`}
                  className="btn btn-primary"
                >
                  💬 Message
                </Link>
                <Link
                  href={`/chats?uid=${match.other_user_id}`}
                  className="btn btn-outline"
                >
                  📞 Voice / 🎥 Video
                </Link>
              </div>
            ) : (
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn btn-primary" disabled title="Chat is locked">
                  💬 Message
                </button>
                <button className="btn btn-outline" disabled title="Chat is locked">
                  📞 Voice / 🎥 Video
                </button>
              </div>
            )}
          </div>

          <div className="divider" style={{ margin: "18px 0" }} />

          <div className="row" style={{ flexWrap: "wrap" }}>
            <button className="btn btn-outline btn-sm" onClick={() => setShowUnmatch(true)}>
              Unmatch
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => setShowReport(true)}>
              Report
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => setShowBlock(true)}>
              Block
            </button>
          </div>
        </div>
      </div>

      <style>{`.chat-seam{margin-top:16px;padding:14px;border:1px dashed var(--border-strong);border-radius:var(--radius-sm);background:var(--rose-50);}`}</style>

      {showReport && (
        <Modal
          title={`Report ${match.other_display_name}`}
          onClose={() => setShowReport(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowReport(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={submitReport} disabled={busy}>
                {busy ? "Filing…" : "File report"}
              </button>
            </>
          }
        >
          <p className="muted small">
            Reports go to our moderation team. Choose the reason that fits best.
          </p>
          <label className="field">
            Reason
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </Modal>
      )}

      {showBlock && (
        <Modal
          title={`Block ${match.other_display_name}?`}
          onClose={() => setShowBlock(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowBlock(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={submitBlock} disabled={busy}>
                {busy ? "Blocking…" : "Block"}
              </button>
            </>
          }
        >
          <p>
            Blocking immediately revokes your match. They won't appear in your deck and
            (in Phase B) any chat or call is torn down.
          </p>
        </Modal>
      )}

      {showUnmatch && (
        <Modal
          title={`Unmatch ${match.other_display_name}?`}
          onClose={() => setShowUnmatch(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowUnmatch(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={submitUnmatch} disabled={busy}>
                {busy ? "Unmatching…" : "Unmatch"}
              </button>
            </>
          }
        >
          <p>This ends the match for both of you. You can re-match later if you both like again.</p>
        </Modal>
      )}
    </div>
  );
}

export default function MatchDetailPage() {
  return (
    <RequireRole allow={["member"]}>
      <MatchDetailInner />
    </RequireRole>
  );
}
