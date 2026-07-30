import type { BadgeTone } from '../components/ui';
import type { Prefs, ReportStatus, Role, UserStatus } from '../api/types';

export function reportStatusTone(status: ReportStatus): BadgeTone {
  switch (status) {
    case 'open':
      return 'warning';
    case 'reviewing':
      return 'info';
    case 'escalated':
      return 'danger';
    case 'resolved':
      return 'success';
    case 'dismissed':
      return 'neutral';
  }
}

export function userStatusTone(status: UserStatus): BadgeTone {
  switch (status) {
    case 'active':
      return 'success';
    case 'warned':
      return 'warning';
    case 'suspended':
      return 'danger';
  }
}

export function roleTone(role: Role): BadgeTone {
  switch (role) {
    case 'member':
      return 'primary';
    case 'moderator':
      return 'info';
    case 'support':
      return 'success';
    case 'admin':
      return 'warning';
  }
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Human-readable preference chips from a profile's prefs blob. */
export function prefChips(prefs: Prefs): string[] {
  const chips: string[] = [];
  if (prefs.seeking) chips.push(String(prefs.seeking));
  if (typeof prefs.distance_km === 'number') chips.push(`≤ ${prefs.distance_km} km`);
  if (Array.isArray(prefs.age_range) && prefs.age_range.length === 2) {
    chips.push(`${prefs.age_range[0]}–${prefs.age_range[1]} yrs`);
  }
  return chips;
}
