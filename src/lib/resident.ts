// Read-side helpers for the resident (tenant) side. Everything is derived from real records in the store view:
// nothing here invents a stay, a roommate or a history entry.
import type { Resident, Room, StayRecord, PaymentRecord, DocumentRecord, Complaint, Review, Property, CheckoutRequest, RoommateChangeRequest, Enquiry, SearchHistoryEntry } from '@/types';

const isLive = (r: Resident) => (r.status ?? 'active') !== 'checked-out';

/**
 * The resident's active stay, or null. A stay counts only when ALL of these are true: the account has a live
 * resident record, a matching stay that is not checked out, and a property that still exists. Otherwise the
 * home page shows discovery instead of an active stay.
 */
export function activeStayOf(accountId: string | null | undefined, v: { residents: Resident[]; stays: StayRecord[]; properties: Property[] }) {
  if (!accountId) return null;
  const resident = v.residents.find((r) => r.tenantId === accountId && isLive(r));
  if (!resident) return null;
  const stay = v.stays.find((s) => s.residentId === resident.id && s.status !== 'checked-out') ?? null;
  if (v.stays.some((s) => s.residentId === resident.id) && !stay) return null; // the stay was closed: never show it as active
  const property = v.properties.find((p) => p.id === resident.propertyId);
  if (!property) return null;
  return { resident, stay, property };
}

/** Roommates in the same room, shown without contact details, money or documents. */
export function roommatesOf(resident: Resident, residents: Resident[]) {
  return residents.filter((r) => r.roomId === resident.roomId && r.id !== resident.id && isLive(r))
    .map((r) => ({ id: r.id, firstName: r.name.split(' ')[0] || r.name, name: r.name, occupation: r.occupation, institution: r.institution, bed: r.bed }));
}

export interface MoveOption { roomId: string; roomNo: string; bed: string; filled: number; total: number }
export interface MoveOptions { allowed: boolean; reason?: string; options: MoveOption[] }

/**
 * Alternatives for a roommate change. Beds are listed ONLY when the request is allowed and the bed is really vacant
 * (derived from allocations, never from a counter). An empty list means "no real vacancy", and the UI says so.
 */
export function moveOptions(resident: Resident, v: { rooms: Room[]; checkoutRequests: CheckoutRequest[]; roommateChangeRequests: RoommateChangeRequest[] }): MoveOptions {
  if (!isLive(resident)) return { allowed: false, reason: 'Your stay has ended.', options: [] };
  if ((resident.status ?? 'active') === 'notice') return { allowed: false, reason: 'You are on notice, so a roommate change is not available.', options: [] };
  if (v.checkoutRequests.some((q) => q.residentId === resident.id && q.status === 'pending')) return { allowed: false, reason: 'You have a pending checkout request.', options: [] };
  if (v.roommateChangeRequests.some((q) => q.residentId === resident.id && q.status === 'pending')) return { allowed: false, reason: 'You already have a pending roommate-change request.', options: [] };
  const options: MoveOption[] = [];
  for (const room of v.rooms) {
    if (room.archived || room.propertyId !== resident.propertyId) continue;
    const beds = room.beds.filter((b) => !b.archived);
    for (const b of beds) {
      if (b.status !== 'vacant') continue;
      if (room.id === resident.roomId && b.label === resident.bed) continue;
      options.push({ roomId: room.id, roomNo: room.roomNo, bed: b.label, filled: beds.filter((x) => x.status !== 'vacant').length, total: beds.length });
    }
  }
  return { allowed: true, options };
}

export interface AccommodationEntry {
  stay: StayRecord; property?: Property; current: boolean;
  documents: number; payments: number; paidTotal: number; complaints: number; review?: Review;
}
/** Every stay of this tenant, newest first, with the records that belong to it. Built only from stays that exist. */
export function accommodationHistory(v: { stays: StayRecord[]; properties: Property[]; documents: DocumentRecord[]; payments: PaymentRecord[]; complaints: Complaint[]; reviews: Review[]; residents: Resident[] }, accountId: string | null | undefined): AccommodationEntry[] {
  if (!accountId) return [];
  return v.stays.filter((s) => s.tenantId === accountId)
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn) || b.createdAt.localeCompare(a.createdAt))
    .map((stay) => ({
      stay, current: stay.status !== 'checked-out', property: v.properties.find((p) => p.id === stay.propertyId),
      documents: v.documents.filter((d) => d.residentId === stay.residentId).length,
      payments: v.payments.filter((p) => p.residentId === stay.residentId).length,
      paidTotal: v.payments.filter((p) => p.residentId === stay.residentId).reduce((a, p) => a + p.paidAmount, 0),
      complaints: v.complaints.filter((c) => c.residentId === stay.residentId || (c.tenantId === accountId && c.propertyId === stay.propertyId)).length,
      review: v.reviews.find((r) => r.tenantId === accountId && r.propertyId === stay.propertyId),
    }));
}

/** The tenant's enquiries, newest first, split into open ones and history (closed or withdrawn). */
export function enquiryHistory(enquiries: Enquiry[], accountId: string | null | undefined) {
  const mine = enquiries.filter((e) => e.tenantId === accountId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = mine.filter((e) => ['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled'].includes(e.status));
  return { all: mine, open, closed: mine.filter((e) => !open.includes(e)) };
}

const FILTER_LABEL: Record<string, string> = { maxBudget: 'Max rent', locality: 'Area', roomType: 'Sharing', food: 'Food', gender: 'For', maxDistance: 'Within', amenities: 'Amenities', sortBy: 'Sort', onlySaved: 'Saved only' };
/** Readable chips for a stored search. */
export function describeSearch(h: Pick<SearchHistoryEntry, 'query' | 'filters'>): string[] {
  const out: string[] = [];
  if (h.query) out.push(`“${h.query}”`);
  for (const [k, v] of Object.entries(h.filters)) {
    const label = FILTER_LABEL[k] ?? k;
    out.push(k === 'maxBudget' ? `${label} ₹${Number(v).toLocaleString('en-IN')}` : k === 'maxDistance' ? `${label} ${v} km` : k === 'onlySaved' ? label : `${label}: ${v}`);
  }
  return out;
}

export interface StayNotice { id: string; tone: 'info' | 'warn' | 'bad' | 'good'; text: string; href?: string }
/**
 * Notices for the active stay, each one backed by a real record: an unpaid or overdue rent record, a document that
 * needs attention, a pending or decided request, a complaint waiting for the resident, or an unread notification.
 */
export function stayNotices(
  resident: Resident,
  v: { payments: PaymentRecord[]; documents: DocumentRecord[]; complaints: Complaint[]; checkoutRequests: CheckoutRequest[]; roommateChangeRequests: RoommateChangeRequest[]; notifications: { id: string; read: boolean; title: string; body: string; href?: string; type: string }[] },
  asOf: string,
): StayNotice[] {
  const out: StayNotice[] = [];
  for (const p of v.payments.filter((x) => x.residentId === resident.id && x.status !== 'waived' && x.paidAmount < x.amount).sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
    const overdue = p.dueDate < asOf;
    out.push({ id: `pay-${p.id}`, tone: overdue ? 'bad' : 'warn', text: `Rent for ${p.period}: ₹${(p.amount - p.paidAmount).toLocaleString('en-IN')} ${overdue ? 'overdue since' : 'due on'} ${p.dueDate}.`, href: '/tenant/resident' });
  }
  for (const d of v.documents.filter((x) => x.residentId === resident.id && ['correction-requested', 'rejected'].includes(x.verification))) {
    out.push({ id: `doc-${d.id}`, tone: 'warn', text: `${d.title}: ${d.verification === 'rejected' ? 'rejected' : 'needs a corrected upload'}${d.verificationNote ? `. ${d.verificationNote}` : '.'}`, href: '/tenant/resident/documents' });
  }
  for (const c of v.complaints.filter((x) => x.residentId === resident.id && x.status === 'resolved')) out.push({ id: `cmp-${c.id}`, tone: 'info', text: `Complaint “${c.title}” was marked resolved. Please confirm the fix or reopen it.`, href: '/tenant/resident/complaints' });
  for (const q of v.checkoutRequests.filter((x) => x.residentId === resident.id && x.status === 'pending')) out.push({ id: `co-${q.id}`, tone: 'info', text: `Your checkout request for ${q.proposedDate} is waiting for approval.`, href: '/tenant/resident' });
  for (const q of v.roommateChangeRequests.filter((x) => x.residentId === resident.id && x.status === 'pending')) out.push({ id: `rc-${q.id}`, tone: 'info', text: 'Your roommate-change request is waiting for approval.', href: '/tenant/resident' });
  for (const n of v.notifications.filter((x) => !x.read && ['system', 'rent', 'message'].includes(x.type)).slice(0, 3)) out.push({ id: `ntf-${n.id}`, tone: 'info', text: `${n.title}: ${n.body}`, href: n.href });
  return out;
}

/** Link that re-runs a stored search on Explore Rooms (the rooms page reads these parameters). */
export const searchHref = (h: Pick<SearchHistoryEntry, 'query' | 'filters'>) => {
  const q = new URLSearchParams();
  if (h.query) q.set('q', h.query);
  for (const [k, v] of Object.entries(h.filters)) q.set(k, v);
  return `/tenant/rooms${q.toString() ? `?${q}` : ''}`;
};
