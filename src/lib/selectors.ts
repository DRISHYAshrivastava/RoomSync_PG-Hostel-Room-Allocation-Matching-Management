// Read-side access control. Given the full store and the signed-in account, returns only what that
// person may see. Pages read this view, so private records never reach another role's screens.
import type { StoreData, Property, Review, PublicAccount, Account, Resident, UserRole } from '@/types';
import { actorFor, operatesProperty, ownsProperty, managesProperty, propertyStaffIds, type Actor } from './permissions';
import { canViewDocument, conversationAllowed } from './ops/comms';
import { reporterRef } from './moderation';

const stripPassword = (a: Account): PublicAccount => { const { password: _pw, ...rest } = a; void _pw; return rest; };

/** Someone the signed-in account may message or call. Only people connected to them through a property or a conversation appear. */
export interface Contact { accountId: string; name: string; role: UserRole; phone: string; propertyId?: string; avatarRef?: string }

function contactsFor(data: StoreData, actor: Actor | null, conversations: { propertyId: string; participantIds: string[] }[]): Contact[] {
  if (!actor) return [];
  const out = new Map<string, Contact>();
  const add = (accountId: string, propertyId: string | undefined, phoneFallback?: string) => {
    if (accountId === actor.id) return;
    const a = data.accounts.find((x) => x.id === accountId);
    if (!a || a.status === 'archived') return;
    const key = `${accountId}|${propertyId ?? ''}`;
    if (!out.has(key)) out.set(key, { accountId, name: a.name, role: a.role, phone: a.phone || phoneFallback || '', propertyId, avatarRef: a.avatarRef });
  };
  for (const c of conversations) for (const id of c.participantIds) add(id, c.propertyId);
  const live = data.residents.filter((r) => (r.status ?? 'active') !== 'checked-out');
  if (actor.role === 'tenant') {
    for (const r of live) if (r.tenantId === actor.id) for (const id of propertyStaffIds(data, r.propertyId)) add(id, r.propertyId);
  } else if (actor.role === 'owner' || actor.role === 'manager') {
    for (const r of live) {
      if (!r.tenantId || !operatesProperty(data, actor, r.propertyId, true)) continue;
      add(r.tenantId, r.propertyId, r.phone);
    }
    for (const p of data.properties) {
      if (!operatesProperty(data, actor, p.id, true)) continue;
      for (const id of propertyStaffIds(data, p.id)) add(id, p.id);
    }
  }
  return [...out.values()];
}

export function isPubliclyListed(p: Property): boolean { return (p.listingStatus ?? 'active') === 'active'; }

/**
 * What a listing looks like to someone who does not operate the property: the owner's private phone number and the
 * list of occupant ids are removed. Owners and assigned managers get the full record.
 */
export function publicListing(p: Property): Property {
  const { currentOccupantIds: _o, ...rest } = p; void _o;
  return { ...rest, ownerPhone: '' };
}

/** Owner/manager of a property never see who wrote an anonymous review. */
export function redactReview(r: Review, actor: Actor | null): Review {
  if (!r.anonymous) return r;
  if (actor && actor.role === 'tenant' && r.tenantId === actor.id) return r; // the author sees their own
  // Everyone else (owner, manager, admin, other residents, signed-out visitors) gets no identifying field at all.
  return { ...r, tenantId: 'anonymous', tenantName: 'Anonymous resident', createdAt: r.createdAt.slice(0, 10) };
}

/** Roommate / platform view of a resident: no contact details, money or documents. */
export function redactResident(r: Resident): Resident {
  return { ...r, notes: undefined, phone: '', email: undefined, emergencyContact: undefined, rent: 0, paid: 0, deposit: undefined, proof: 'none', docs: { agreement: false, idProof: false, deposit: false, emergency: false }, sourceId: undefined, stayId: undefined };
}

export function viewFor(data: StoreData, accountId: string | null | undefined) {
  const actor = actorFor(data, accountId);
  const role = actor?.role;
  const operates = (pid: string) => operatesProperty(data, actor, pid, true);

  // Properties: owners/managers/admin see non-public listings they are connected to; everyone else sees active ones.
  const properties = data.properties.filter((p) => {
    if (role === 'admin') return true;
    if (role === 'owner') return p.ownerId === actor!.id ? p.listingStatus !== 'removed' : isPubliclyListed(p);
    if (role === 'manager') return managesProperty(data, actor, p.id, true) ? p.listingStatus !== 'removed' : isPubliclyListed(p);
    return isPubliclyListed(p);
  }).map((p) => (operates(p.id) ? p : publicListing(p)));

  const accounts: PublicAccount[] = data.accounts
    .filter((a) => {
      if (role === 'admin') return true; // admins also see removed (archived) accounts so history and counts stay complete
      if (a.status === 'archived') return false;
      if (!actor) return false;
      if (a.id === actor.id) return true;
      if (role === 'owner') return a.role === 'manager' && a.ownerId === actor.id;
      if (role === 'manager') return a.id === actor.ownerId;
      return false;
    })
    .map(stripPassword);

  const liveRes = data.residents.filter((r) => (r.status ?? 'active') !== 'checked-out');
  let residents: Resident[] = [];
  if (role === 'owner' || role === 'manager') residents = liveRes.filter((r) => operates(r.propertyId));
  else if (role === 'tenant') {
    // Own record in full; roommates in the same room with contact, rent and document details removed.
    const mine = liveRes.filter((r) => r.tenantId === actor!.id).map((r) => ({ ...r, notes: undefined }));
    const rooms = new Set(mine.map((r) => r.roomId));
    residents = [...mine, ...liveRes.filter((r) => r.tenantId !== actor!.id && rooms.has(r.roomId)).map(redactResident)];
  } else if (role === 'admin') residents = liveRes.map((r) => ({ ...redactResident(r), name: 'Resident' })); // counts only
  // Full history (including checked-out stays) for the people allowed to see it.
  const allResidents = data.residents
    .filter((r) => (role === 'tenant' ? r.tenantId === actor!.id : (role === 'owner' || role === 'manager') && operates(r.propertyId)))
    .map((r) => (role === 'tenant' ? { ...r, notes: undefined } : r));

  // Bed occupancy is public (it is what "vacant" means); who sleeps in a bed is not, except for your own bed.
  const myResidentIds = new Set(data.residents.filter((r) => role === 'tenant' && r.tenantId === actor?.id).map((r) => r.id));
  const rooms = data.rooms.filter((r) => !r.archived).map((r) => ({
    ...r,
    beds: r.beds.filter((b) => !b.archived).map((b) => (b.residentId && !operates(r.propertyId) && !myResidentIds.has(b.residentId) ? { ...b, residentId: undefined } : b)),
  }));

  const complaints = data.complaints.filter((c) => {
    if (!actor || c.archived) return false;
    if (role === 'tenant') return c.tenantId === actor.id;
    return role === 'owner' || role === 'manager' ? operates(c.propertyId) : false;
  });

  const reviews = data.reviews.filter((r) => !r.archived).map((r) => redactReview(r, actor));

  // Withdrawn enquiries stay visible (they are history); other archived ones are hidden.
  const enquiries = data.enquiries.filter((e) => {
    if ((e.archived && e.status !== 'withdrawn') || !actor) return false;
    if (role === 'tenant') return e.tenantId === actor.id;
    return role === 'owner' || role === 'manager' ? operates(e.propertyId) : false;
  });

  const stays = data.stays.filter((s) => (role === 'tenant' ? s.tenantId === actor?.id : (role === 'owner' || role === 'manager') && operates(s.propertyId)));
  const payments = data.payments.filter((p) => (role === 'tenant' ? p.tenantId === actor?.id : (role === 'owner' || role === 'manager') && operates(p.propertyId)));
  const documents = data.documents.filter((d) => !d.archived && canViewDocument(data, actor, d));

  const conversations = data.conversations.filter((c) => !!actor && c.participantIds.includes(actor.id) && conversationAllowed(data, c, false));
  const convIds = new Set(conversations.map((c) => c.id));
  const messages = data.messages.filter((m) => convIds.has(m.conversationId));
  const notifications = data.notifications.filter((n) => !!actor && n.recipientId === actor.id);

  const technicians = data.technicians.filter((t) => {
    if (!actor) return false;
    if (role === 'owner') return t.ownerId === actor.id;
    if (role === 'manager') return t.ownerId === actor.ownerId && t.propertyIds.some((pid) => operates(pid));
    return false;
  });

  const checkoutRequests = data.checkoutRequests.filter((q) => (role === 'tenant' ? q.tenantId === actor?.id : (role === 'owner' || role === 'manager') && operates(q.propertyId)));
  const roommateChangeRequests = data.roommateChangeRequests.filter((q) => (role === 'tenant' ? q.tenantId === actor?.id : (role === 'owner' || role === 'manager') && operates(q.propertyId)));

  const listingReports = data.listingReports
    .filter((r) => role === 'admin' || (role === 'tenant' && r.reporterId === actor?.id) || (role === 'owner' && ownsProperty(data, actor, r.propertyId, true)))
    // Only admins see which account reported; owners never learn the reporter. Admin screens show `reporterRef`, never the account.
    .map((r) => {
      if (role === 'admin') return { ...r, reporterRef: reporterRef(r.reporterId) };
      if (role === 'tenant' && r.reporterId === actor?.id) return r;
      const { thread: _t, ...rest } = r; void _t; // owners do not see the admin's conversation with the reporter
      return { ...rest, reporterId: 'hidden' };
    });
  const accountActions = data.accountActions.filter(() => role === 'admin');
  // A suspended or removed listing keeps showing its status and reason to the people who run it.
  const listingNotices = data.properties
    .filter((p) => (p.listingStatus ?? 'active') !== 'active' && (role === 'owner' ? p.ownerId === actor?.id : role === 'manager' ? managesProperty(data, actor, p.id, true) : false))
    .map((p) => ({ propertyId: p.id, name: p.name, status: p.listingStatus as 'suspended' | 'removed', reason: p.statusReason ?? '', by: p.statusBy, at: p.statusAt ?? p.archivedAt }));
  // A resident keeps their own home even when its listing is hidden from discovery. Never used for search or browsing.
  const stayProperties = role === 'tenant'
    ? data.properties.filter((p) => data.residents.some((r) => r.tenantId === actor?.id && r.propertyId === p.id)).map(publicListing)
    : [];
  const moderationActions = data.moderationActions.filter((m) => role === 'admin' || (role === 'owner' && ownsProperty(data, actor, m.propertyId, true)));

  const searchHistory = data.searchHistory.filter((h) => role === 'tenant' && h.tenantId === actor?.id);
  const managerRegistrations = data.managerRegistrations.filter((r) => role === 'admin' || (role === 'owner' && r.ownerId === actor?.id));

  const contacts = contactsFor(data, actor, conversations);

  // Mess menus and reviews are public listing information. Reviewer identity is hidden except for your own review.
  const visibleIds = new Set([...properties.map((p) => p.id), ...stayProperties.map((p) => p.id)]);
  const messMenus = data.messMenus.filter((m) => visibleIds.has(m.propertyId));
  const messReviews = data.messReviews.filter((r) => visibleIds.has(r.propertyId))
    .map((r) => (actor && r.tenantId === actor.id ? r : { ...r, tenantId: 'hidden', residentId: 'hidden' }));
  const bedOffers = data.bedOffers.filter((o) => (role === 'tenant' ? o.tenantId === actor?.id : (role === 'owner' || role === 'manager') && operates(o.propertyId)));

  return {
    actor, contacts, properties, accounts, residents, allResidents, rooms, complaints, reviews, enquiries, stays, payments, documents,
    conversations, messages, notifications, technicians, checkoutRequests, roommateChangeRequests, listingReports, moderationActions, accountActions, listingNotices, stayProperties,
    searchHistory, managerRegistrations, messMenus, messReviews, bedOffers,
  };
}
export type StoreView = ReturnType<typeof viewFor>;
