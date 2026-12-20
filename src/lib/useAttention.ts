'use client';

import { useApp } from '@/context/AppContext';
import { isOpenEnquiry } from '@/lib/ops/enquiries';
import { tenantStaysHere } from '@/lib/ops/enquiryFlow';

/**
 * Counts for the sidebar badges, so nobody has to open every page to find out something is waiting.
 * Everything is derived from real records: enquiries, bed requests, offers and unread notifications.
 */
export function useAttention() {
  const { enquiries, bedOffers, notifications, residents, currentAccount } = useApp();
  const role = currentAccount?.role;
  const unreadEnq = new Set(notifications.filter((n) => !n.read && n.refType === 'enquiry' && n.refId).map((n) => n.refId as string));

  // Staff: enquiries that need an answer (new, or the tenant wrote last, or asked for a call / bed) and are not already residents here.
  const staffEnquiries = enquiries.filter((e) => isOpenEnquiry(e) && !tenantStaysHere({ residents }, e)
    && (e.status === 'pending' || e.status === 'viewed' || unreadEnq.has(e.id))).length;
  // Staff: bed requests with no offer yet, plus offers where the tenant asked for changes.
  const bedRequests = enquiries.filter((e) => isOpenEnquiry(e) && !!e.bedRequest && !tenantStaysHere({ residents }, e)
    && !bedOffers.some((o) => o.tenantId === e.tenantId && o.propertyId === e.propertyId && (o.status === 'pending' || o.status === 'accepted'))).length;
  const changeRequests = bedOffers.filter((o) => o.status === 'pending' && o.changeRequest && !o.changeRequest.resolvedAt).length;

  // Tenant: enquiries with something new, and offers waiting for an answer.
  const tenantEnquiries = unreadEnq.size;
  const tenantOffers = bedOffers.filter((o) => o.status === 'pending').length;

  return { role, staffEnquiries, staffBedActions: bedRequests + changeRequests, tenantEnquiries, tenantOffers };
}
