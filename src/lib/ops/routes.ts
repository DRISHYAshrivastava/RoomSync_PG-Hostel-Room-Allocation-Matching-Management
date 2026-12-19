// Where a notification should take each role. A notification is stored once per recipient, so the
// destination is resolved for that recipient's role: an owner is never sent to a /manager page
// (which would bounce them to the login screen) and a resident is never sent to a staff page.
import type { UserRole, Notification, NotificationType } from '@/types';

export const ROLE_BASE: Record<UserRole, string> = { tenant: '/tenant', owner: '/owner', manager: '/manager', admin: '/admin' };

/** A single path, or one path per role when the destination differs (for example a resident profile). */
export type HrefInput = string | Partial<Record<UserRole, string>>;

interface RouteInput { type: NotificationType; refType?: string; refId?: string; href?: HrefInput }

const belongsTo = (role: UserRole, path: string) => path === ROLE_BASE[role] || path.startsWith(`${ROLE_BASE[role]}/`);
const withConv = (path: string, id?: string) => (id ? `${path}?c=${encodeURIComponent(id)}` : path);

/** Default destination for a notification type, for the role that receives it. */
export function defaultHref(role: UserRole, n: Pick<RouteInput, 'type' | 'refType' | 'refId'>): string {
  const { type, refType, refId } = n;
  switch (role) {
    case 'tenant':
      if (type === 'moderation' && refType === 'listing-report') return '/tenant/reports';
      if (type === 'message') return withConv('/tenant/resident/messages', refId);
      if (type === 'document') return '/tenant/resident/documents';
      if (type === 'complaint') return '/tenant/resident/complaints';
      if ((type === 'enquiry' || type === 'visit') && refType === 'enquiry' && refId) return `/tenant/requests/${encodeURIComponent(refId)}`;
      if (type === 'enquiry' || type === 'visit') return '/tenant/requests';
      if (type === 'moderation') return '/tenant/rooms';
      if (['rent', 'system', 'checkout', 'roommate-change'].includes(type)) return '/tenant/resident';
      return '/tenant/dashboard';
    case 'owner':
      if (type === 'message') return withConv('/owner/messages', refId);
      if (refType === 'resident' && refId) return `/owner/residents/${encodeURIComponent(refId)}`;
      if (refType === 'review') return '/owner/complaints';
      if (type === 'complaint') return '/owner/complaints';
      if ((type === 'enquiry' || type === 'visit') && refType === 'enquiry' && refId) return `/owner/requests/${encodeURIComponent(refId)}`;
      if (type === 'enquiry' || type === 'visit') return '/owner/requests';
      if (type === 'registration') return '/owner/managers';
      if (type === 'moderation') return '/owner/rooms';
      if (['document', 'rent', 'checkout', 'roommate-change', 'system'].includes(type)) return '/owner/residents';
      return '/owner/dashboard';
    case 'manager':
      if (type === 'message') return withConv('/manager/messages', refId);
      if (refType === 'resident' && refId) return `/manager/residents/${encodeURIComponent(refId)}`;
      if (type === 'complaint') return '/manager/complaints';
      if (type === 'roommate-change') return '/manager/allocation';
      if ((type === 'enquiry' || type === 'visit') && refType === 'enquiry' && refId) return `/manager/enquiries/${encodeURIComponent(refId)}`;
      if (type === 'enquiry' || type === 'visit') return '/manager/dashboard';
      if (['document', 'rent', 'checkout', 'system'].includes(type)) return '/manager/residents';
      return '/manager/dashboard';
    case 'admin':
      if (type === 'moderation' && refType === 'listing-report' && refId) return `/admin/reports/${encodeURIComponent(refId)}`;
      return type === 'moderation' ? '/admin/listings' : '/admin/dashboard';
  }
}

/** The destination for one recipient: an explicit path is used only if that role may open it. */
export function resolveHref(role: UserRole, n: RouteInput): string {
  const given = typeof n.href === 'string' ? n.href : n.href?.[role];
  return given && belongsTo(role, given) ? given : defaultHref(role, n);
}

/** Render-time guard for notifications saved before routing was role-aware. */
export function notificationHref(role: UserRole, n: Pick<Notification, 'type' | 'refType' | 'refId' | 'href'>): string {
  return resolveHref(role, n);
}
