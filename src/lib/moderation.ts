// Moderation helpers: labels, the protected reporter reference, queue filtering and the admin overview numbers.
// Everything is calculated from real store records. Nothing here is a sample value.
import type { Account, AccountAction, ListingReport, ModerationAction, ModerationActionType, Property, PublicAccount, ReportStatus } from '@/types';

export const REPORT_CATEGORIES = [
  'Misleading photos', 'Incorrect rent or fees', 'Fake or duplicate listing', 'Property does not exist', 'Unsafe or unhygienic conditions',
  'Owner asked for payment outside the platform', 'Harassment or discrimination', 'Other',
] as const;

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  pending: 'Pending', 'under-review': 'Under review', 'info-requested': 'Info requested', closed: 'Closed', actioned: 'Action taken',
};
export const REPORT_STATUS_CLASS: Record<ReportStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200', 'under-review': 'bg-sky-50 text-sky-800 border-sky-200', 'info-requested': 'bg-violet-50 text-violet-800 border-violet-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200', actioned: 'bg-rose-50 text-rose-800 border-rose-200',
};
export const ACTION_LABEL: Record<ModerationActionType, string> = {
  review: 'Marked under review', 'request-info': 'Requested more information', close: 'Approved and closed the report', suspend: 'Suspended the listing', remove: 'Removed the listing', restore: 'Restored the listing',
};
export const OPEN_REPORT: ReportStatus[] = ['pending', 'under-review', 'info-requested'];
export const isOpenReport = (r: Pick<ListingReport, 'status'>) => OPEN_REPORT.includes(r.status);

/** Stable reference for a reporter (for example REP-4K9Q2). It cannot be turned back into the account. */
export function reporterRef(accountId: string): string {
  let h = 2166136261;
  for (const ch of `roomsync-reporter:${accountId}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return `REP-${h.toString(36).toUpperCase().padStart(5, '0').slice(-5)}`;
}

export interface ReportFilters { q: string; status: ReportStatus | 'all' | 'open'; category: string; from: string; to: string }
export const NO_FILTERS: ReportFilters = { q: '', status: 'all', category: 'all', from: '', to: '' };

/** Queue filter: free text (property, owner, reason, description, reference), status, reason category and a date range (inclusive). */
export function filterReports(reports: ListingReport[], properties: Pick<Property, 'id' | 'name' | 'ownerName' | 'locality'>[], f: ReportFilters): ListingReport[] {
  const q = f.q.trim().toLowerCase();
  return reports.filter((r) => {
    const p = properties.find((x) => x.id === r.propertyId);
    if (f.status === 'open' ? !isOpenReport(r) : f.status !== 'all' && r.status !== f.status) return false;
    if (f.category !== 'all' && r.category !== f.category) return false;
    const day = r.createdAt.slice(0, 10);
    if (f.from && day < f.from) return false;
    if (f.to && day > f.to) return false;
    if (q && !`${p?.name ?? ''} ${p?.ownerName ?? ''} ${p?.locality ?? ''} ${r.category} ${r.description} ${r.reporterRef ?? ''} ${r.id}`.toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface AdminMetrics {
  usersByRole: { owner: number; manager: number; tenant: number; admin: number };
  accounts: { total: number; active: number; suspended: number; removed: number; pendingApproval: number };
  listings: { total: number; approved: number; awaitingApproval: number; suspended: number; removed: number };
  reports: { pending: number; underReview: number; infoRequested: number; open: number; resolved: number; total: number };
}

/** Overview numbers. Accounts and listings are counted once each; "removed" accounts are archived, never deleted. */
export function adminMetrics(v: { accounts: Pick<Account, 'role' | 'status'>[]; properties: Pick<Property, 'listingStatus' | 'verified'>[]; listingReports: Pick<ListingReport, 'status'>[] }): AdminMetrics {
  const live = v.accounts.filter((a) => a.status !== 'archived');
  const by = (role: Account['role']) => live.filter((a) => a.role === role).length;
  const st = (s: Account['status']) => v.accounts.filter((a) => a.status === s).length;
  const ls = (p: Pick<Property, 'listingStatus'>) => p.listingStatus ?? 'active';
  const rs = (s: ReportStatus) => v.listingReports.filter((r) => r.status === s).length;
  return {
    usersByRole: { owner: by('owner'), manager: by('manager'), tenant: by('tenant'), admin: by('admin') },
    accounts: { total: live.length, active: st('active'), suspended: st('suspended'), removed: st('archived'), pendingApproval: st('pending') },
    listings: {
      total: v.properties.length,
      approved: v.properties.filter((p) => ls(p) === 'active' && p.verified).length,
      awaitingApproval: v.properties.filter((p) => ls(p) === 'active' && !p.verified).length,
      suspended: v.properties.filter((p) => ls(p) === 'suspended').length,
      removed: v.properties.filter((p) => ls(p) === 'removed').length,
    },
    reports: { pending: rs('pending'), underReview: rs('under-review'), infoRequested: rs('info-requested'), open: rs('pending') + rs('under-review') + rs('info-requested'), resolved: rs('closed') + rs('actioned'), total: v.listingReports.length },
  };
}

export interface ActivityItem { id: string; at: string; kind: 'report' | 'listing' | 'account'; text: string; href?: string }
/** Most recent real events: new reports, moderation actions and account actions, newest first. */
export function recentActivity(v: { listingReports: ListingReport[]; moderationActions: ModerationAction[]; accountActions: AccountAction[]; properties: Pick<Property, 'id' | 'name'>[]; accounts: Pick<PublicAccount, 'id' | 'name'>[] }, limit = 8): ActivityItem[] {
  const pname = (id: string) => v.properties.find((p) => p.id === id)?.name ?? 'a listing';
  const aname = (id: string) => v.accounts.find((a) => a.id === id)?.name ?? 'an account';
  const items: ActivityItem[] = [
    ...v.listingReports.map((r): ActivityItem => ({ id: `r-${r.id}`, at: r.createdAt, kind: 'report', text: `New report about ${pname(r.propertyId)}: ${r.category}`, href: `/admin/reports/${r.id}` })),
    ...v.moderationActions.map((m): ActivityItem => ({ id: `m-${m.id}`, at: m.at, kind: 'listing', text: `${ACTION_LABEL[m.action]}: ${pname(m.propertyId)}`, href: m.reportId ? `/admin/reports/${m.reportId}` : '/admin/listings' })),
    ...v.accountActions.map((a): ActivityItem => ({ id: `a-${a.id}`, at: a.at, kind: 'account', text: `${a.action === 'suspend' ? 'Suspended' : a.action === 'reactivate' ? 'Reactivated' : 'Removed'} account: ${aname(a.accountId)}`, href: '/admin/users' })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
