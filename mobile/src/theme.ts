/** Central design tokens — colors, spacing, radius, typography. */

export const colors = {
  primary: '#FF4F81',
  primaryDark: '#E23A6B',
  primarySoft: '#FFE4EC',
  bg: '#FFF7FA',
  surface: '#FFFFFF',
  border: '#F0D7E0',
  text: '#241017',
  textMuted: '#8A6B75',
  success: '#1F9D6B',
  warning: '#C98A00',
  danger: '#D6435B',
  info: '#3B6FD4',
  // Role accent colors (staff dashboards).
  member: '#FF4F81',
  moderator: '#7A5AF8',
  support: '#0EA5A5',
  admin: '#D97706',
  overlay: 'rgba(36,16,23,0.45)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
};

export const font = {
  h1: 28,
  h2: 22,
  h3: 18,
  body: 15,
  small: 13,
  tiny: 11,
};

/** Deterministic accent color derived from a name (for initials avatars). */
const AVATAR_PALETTE = [
  '#FF4F81',
  '#7A5AF8',
  '#0EA5A5',
  '#D97706',
  '#3B6FD4',
  '#1F9D6B',
  '#C0417A',
  '#5A7D2A',
];

export function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) & 0xffffffff;
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
