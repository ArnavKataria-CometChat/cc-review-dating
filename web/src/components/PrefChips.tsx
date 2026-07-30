// Render a member's preferences (seeking / distance / age range) as chips.

export default function PrefChips({ prefs }: { prefs: Record<string, unknown> }) {
  const chips: string[] = [];
  const seeking = prefs["seeking"];
  if (typeof seeking === "string") chips.push(seeking.replace(/-/g, " "));

  const distance = prefs["distance_km"];
  if (typeof distance === "number") chips.push(`within ${distance} km`);

  const range = prefs["age_range"];
  if (Array.isArray(range) && range.length === 2) {
    chips.push(`ages ${range[0]}–${range[1]}`);
  }

  if (chips.length === 0) return null;
  return (
    <div className="chips">
      {chips.map((c) => (
        <span key={c} className="chip">
          {c}
        </span>
      ))}
    </div>
  );
}
