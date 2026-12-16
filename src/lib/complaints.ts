import type { Complaint, ComplaintStatus } from '@/types';

/** What staff may do next from each status. Residents act separately (confirm / reopen). */
export const STAFF_NEXT: Record<ComplaintStatus, ComplaintStatus[]> = {
  open: ['seen', 'assigned', 'in-progress', 'escalated'],
  reopened: ['seen', 'assigned', 'in-progress', 'escalated'],
  seen: ['assigned', 'in-progress', 'escalated'],
  assigned: ['assigned', 'visit-scheduled', 'in-progress', 'escalated'],
  'visit-scheduled': ['assigned', 'visit-scheduled', 'in-progress', 'escalated'],
  'in-progress': ['resolved', 'escalated'],
  escalated: ['assigned', 'in-progress'],
  resolved: [],
  confirmed: ['closed'],
  closed: [],
};


/** The eight lifecycle stages shown on every complaint. Reopened and escalated are side states. */
export const STEPS: { status: ComplaintStatus; short: string; label: string }[] = [
  { status: 'open', short: 'Sent', label: 'Submitted' },
  { status: 'seen', short: 'Seen', label: 'Seen' },
  { status: 'assigned', short: 'Tech', label: 'Technician assigned' },
  { status: 'visit-scheduled', short: 'Visit', label: 'Visit scheduled' },
  { status: 'in-progress', short: 'Work', label: 'In progress' },
  { status: 'resolved', short: 'Fixed', label: 'Resolution submitted' },
  { status: 'confirmed', short: 'OK', label: 'Resident confirmed' },
  { status: 'closed', short: 'Done', label: 'Closed' },
];
export const stepIndex = (s: ComplaintStatus): number => (s === 'reopened' ? 0 : s === 'escalated' ? 4 : STEPS.findIndex((x) => x.status === s));
export const statusLabel = (s: ComplaintStatus) => (s === 'reopened' ? 'Reopened' : s === 'escalated' ? 'Escalated' : STEPS.find((x) => x.status === s)?.label ?? s);

export type Bucket = 'all' | 'new' | 'active' | 'review' | 'done';
export const BUCKETS: { key: Bucket; label: string }[] = [
  { key: 'all', label: 'All' }, { key: 'new', label: 'New' }, { key: 'active', label: 'In progress' }, { key: 'review', label: 'Awaiting resident' }, { key: 'done', label: 'Closed' },
];
export function bucketOf(c: Complaint): Exclude<Bucket, 'all'> {
  if (['open', 'reopened', 'seen'].includes(c.status)) return 'new';
  if (['assigned', 'visit-scheduled', 'in-progress', 'escalated'].includes(c.status)) return 'active';
  if (c.status === 'resolved' || c.status === 'confirmed') return 'review';
  return 'done';
}
export const PRIORITY_BAR: Record<Complaint['priority'], string> = { high: 'bg-rose-500', medium: 'bg-amber-400', low: 'bg-sky-400' };

export function ago(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'just now'; if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24); return d < 31 ? `${d}d ago` : new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
export const whenLabel = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function searchComplaints(list: Complaint[], q: string): Complaint[] {
  const s = q.trim().toLowerCase(); if (!s) return list;
  return list.filter((c) => [c.id, c.title, c.category, c.propertyName, c.residentName, c.roomNo, c.bed, c.technician?.name].some((v) => (v ?? '').toLowerCase().includes(s)));
}
