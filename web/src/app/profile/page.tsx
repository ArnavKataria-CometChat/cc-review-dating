"use client";

import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Profile } from "@/lib/types";
import Avatar from "@/components/Avatar";
import RequireRole from "@/components/RequireRole";
import { Banner, PageHead, Spinner } from "@/components/ui";

const SEEKING_OPTIONS = ["long-term", "casual", "friends-first"];

function ProfileInner() {
  const { user, refresh } = useAuth();

  const [loaded, setLoaded] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // Form fields
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState(18);
  const [bio, setBio] = useState("");
  const [seeking, setSeeking] = useState("long-term");
  const [distance, setDistance] = useState(25);
  const [ageMin, setAgeMin] = useState(25);
  const [ageMax, setAgeMax] = useState(40);

  useEffect(() => {
    api
      .getProfile()
      .then((p) => {
        setLoaded(p);
        setDisplayName(p.display_name);
        setAge(p.age);
        setBio(p.bio);
        const prefs = p.prefs || {};
        if (typeof prefs.seeking === "string") setSeeking(prefs.seeking);
        if (typeof prefs.distance_km === "number") setDistance(prefs.distance_km);
        const range = prefs.age_range;
        if (Array.isArray(range) && range.length === 2) {
          setAgeMin(Number(range[0]));
          setAgeMax(Number(range[1]));
        }
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load profile.");
        setLoaded({ display_name: "", age: 18, bio: "", photos: [], prefs: {} });
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await api.updateProfile({
        display_name: displayName,
        age,
        bio,
        prefs: {
          seeking,
          distance_km: distance,
          age_range: [ageMin, ageMax],
        },
      });
      setSaved(true);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save profile.");
    } finally {
      setBusy(false);
    }
  }

  if (!user || loaded === null) return <Spinner />;

  return (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      <PageHead title="Your profile" subtitle="This is what potential matches see." />

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div className="row">
          <Avatar name={displayName || user.name} size={64} seed={user.id} />
          <div>
            <h2 style={{ fontSize: 20 }}>
              {displayName || user.name}
              <span className="muted" style={{ fontWeight: 600 }}>
                {" "}
                · {age}
              </span>
            </h2>
            <div className="tiny muted">{user.email}</div>
          </div>
        </div>
        <p className="tiny muted" style={{ marginTop: 12 }}>
          No profile photo — Kindred uses initials, not stock portraits. Photo upload
          arrives with the moderated media review flow later.
        </p>
      </div>

      <form className="card card-pad stack" onSubmit={save}>
        {saved && <Banner kind="success">Profile saved.</Banner>}
        {error && <Banner kind="error">{error}</Banner>}

        <label className="field">
          Display name
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={120}
            required
          />
        </label>

        <label className="field">
          Age
          <input
            type="number"
            min={18}
            max={120}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            required
          />
        </label>

        <label className="field">
          Bio
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell people what you're about…"
            maxLength={500}
          />
        </label>

        <div className="divider" />
        <h3 style={{ fontSize: 15 }}>Preferences</h3>

        <label className="field">
          Seeking
          <select value={seeking} onChange={(e) => setSeeking(e.target.value)}>
            {SEEKING_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o.replace(/-/g, " ")}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          Max distance: {distance} km
          <input
            type="range"
            min={1}
            max={100}
            value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
          />
        </label>

        <div className="row" style={{ alignItems: "flex-end" }}>
          <label className="field" style={{ flex: 1 }}>
            Age range (min)
            <input
              type="number"
              min={18}
              max={120}
              value={ageMin}
              onChange={(e) => setAgeMin(Number(e.target.value))}
            />
          </label>
          <label className="field" style={{ flex: 1 }}>
            Age range (max)
            <input
              type="number"
              min={18}
              max={120}
              value={ageMax}
              onChange={(e) => setAgeMax(Number(e.target.value))}
            />
          </label>
        </div>

        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </form>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireRole allow={["member"]}>
      <ProfileInner />
    </RequireRole>
  );
}
