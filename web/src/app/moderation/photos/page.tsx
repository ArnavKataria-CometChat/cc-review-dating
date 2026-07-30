"use client";

import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import type { Profile } from "@/lib/types";
import RequireRole from "@/components/RequireRole";
import { Banner, Empty, PageHead, Spinner } from "@/components/ui";

function PhotosInner() {
  const [pending, setPending] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .photosPending()
      .then(setPending)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load queue.");
        setPending([]);
      });
  }, []);

  return (
    <div>
      <PageHead
        title="Photo review"
        subtitle="Profile photos awaiting approval before they go live."
      />
      {error && (
        <div style={{ marginBottom: 14 }}>
          <Banner kind="error">{error}</Banner>
        </div>
      )}
      {pending === null ? (
        <Spinner />
      ) : pending.length === 0 ? (
        <div className="card card-pad">
          <Empty
            icon="🖼️"
            title="Nothing to review"
            hint="Kindred profiles ship without stock portraits — this queue fills once members upload their own photos (a moderated flow planned alongside Phase B)."
          />
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
          {pending.map((p, i) => (
            <div className="card card-pad" key={i}>
              <strong>{p.display_name}</strong>
              <div className="tiny muted">{p.photos.length} photo(s) pending</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PhotosPage() {
  return (
    <RequireRole allow={["moderator", "admin"]}>
      <PhotosInner />
    </RequireRole>
  );
}
