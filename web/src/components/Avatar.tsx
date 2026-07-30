// Initials-only avatar. Per product spec there are NO people-photos anywhere in
// this app — every avatar renders name-derived initials on a deterministic
// color. There is intentionally no image src prop.

interface AvatarProps {
  name: string;
  size?: number;
  seed?: number | string;
}

const PALETTE = [
  "#f43f6b",
  "#7c5cff",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hashOf(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export default function Avatar({ name, size = 44, seed }: AvatarProps) {
  const key = seed !== undefined ? String(seed) : name;
  const color = PALETTE[hashOf(key) % PALETTE.length];
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: color,
      }}
    >
      {initials(name)}
    </span>
  );
}
