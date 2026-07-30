"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ROLE_HOME, ROLE_LABELS, type DemoInfo, type Role } from "@/lib/types";
import Avatar from "@/components/Avatar";
import { Banner } from "@/components/ui";

const ROLE_ORDER: Role[] = ["member", "moderator", "support", "admin"];

const ROLE_BLURB: Record<Role, string> = {
  member: "Swipe, match, and connect",
  moderator: "Review reports & keep it safe",
  support: "Help members with their accounts",
  admin: "Own the platform & manage staff",
};

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demo, setDemo] = useState<DemoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in → bounce to role home.
  useEffect(() => {
    if (!loading && user) router.replace(ROLE_HOME[user.role]);
  }, [loading, user, router]);

  // Pull demo logins + shared password from the backend meta route.
  useEffect(() => {
    api
      .demoInfo()
      .then((info) => {
        setDemo(info);
        setPassword((p) => p || info.demo_password);
      })
      .catch(() => setDemo(null));
  }, []);

  async function submit(e: React.FormEvent, creds?: { email: string; password: string }) {
    e.preventDefault();
    const em = creds?.email ?? email;
    const pw = creds?.password ?? password;
    setError(null);
    setSubmitting(true);
    try {
      const me = await login(em, pw);
      router.replace(ROLE_HOME[me.role]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Login failed. Please try again.",
      );
      setSubmitting(false);
    }
  }

  function fillAndLogin(role: Role) {
    if (!demo) return;
    const em = demo.demo_logins[role];
    if (!em) return;
    setEmail(em);
    setPassword(demo.demo_password);
    void submit({ preventDefault() {} } as React.FormEvent, {
      email: em,
      password: demo.demo_password,
    });
  }

  return (
    <div className="auth-wrap">
      <style>{authStyles}</style>
      <div className="auth-card card">
        <div className="auth-brand">
          <span className="mark">♥</span>
          <span>Kindred</span>
        </div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="muted small" style={{ marginTop: 4 }}>
          Sign in to discover your matches.
        </p>

        <form className="stack" style={{ marginTop: 18 }} onSubmit={(e) => submit(e)}>
          {error && <Banner kind="error">{error}</Banner>}
          <label className="field">
            Email
            <input
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>

      <div className="auth-card card demo-card">
        <div className="spread" style={{ marginBottom: 6 }}>
          <h2 style={{ fontSize: 16 }}>Demo accounts</h2>
          {demo && (
            <span className="badge badge-gray">
              password: <code style={{ marginLeft: 4 }}>{demo.demo_password}</code>
            </span>
          )}
        </div>
        <p className="muted tiny" style={{ margin: "0 0 12px" }}>
          One tap signs you in as that role. All share the same demo password.
        </p>
        {!demo && (
          <Banner kind="info">
            Demo logins load from the backend. Start the API at{" "}
            <code>{process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}</code>.
          </Banner>
        )}
        <div className="demo-grid">
          {demo &&
            ROLE_ORDER.map((role) => {
              const em = demo.demo_logins[role];
              if (!em) return null;
              return (
                <button
                  key={role}
                  className="demo-item"
                  onClick={() => fillAndLogin(role)}
                  disabled={submitting}
                  type="button"
                >
                  <Avatar name={ROLE_LABELS[role]} size={38} seed={role} />
                  <div className="demo-text">
                    <div className="row" style={{ gap: 6 }}>
                      <strong>{ROLE_LABELS[role]}</strong>
                    </div>
                    <div className="tiny muted">{ROLE_BLURB[role]}</div>
                    <div className="tiny" style={{ color: "var(--ink-400)" }}>{em}</div>
                  </div>
                  <span className="demo-go">→</span>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}

const authStyles = `
.auth-wrap {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  gap: 18px;
  padding: 32px 16px;
  grid-template-columns: 1fr;
  background:
    radial-gradient(1000px 500px at 15% -10%, #ffe0e7 0%, transparent 55%),
    radial-gradient(900px 500px at 110% 10%, #e9deff 0%, transparent 55%),
    var(--bg);
  align-content: center;
}
@media (min-width: 900px) {
  .auth-wrap { grid-template-columns: 400px 400px; align-items: stretch; }
}
.auth-card { padding: 26px; width: 100%; max-width: 420px; }
.auth-brand { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 20px; letter-spacing: -0.02em; }
.auth-brand .mark { color: var(--rose-500); font-size: 22px; }
.auth-title { font-size: 24px; margin-top: 16px; letter-spacing: -0.02em; }
.demo-card { display: flex; flex-direction: column; }
.demo-grid { display: flex; flex-direction: column; gap: 8px; }
.demo-item {
  display: flex; align-items: center; gap: 12px; text-align: left;
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 10px 12px; cursor: pointer;
  transition: border-color .15s ease, background .15s ease;
}
.demo-item:hover:not(:disabled) { border-color: var(--rose-500); background: var(--rose-50); }
.demo-item:disabled { opacity: .6; cursor: not-allowed; }
.demo-text { flex: 1; min-width: 0; }
.demo-go { color: var(--ink-400); font-size: 18px; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .92em; }
`;
