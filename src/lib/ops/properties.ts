import type { StoreData, Property, Room, Bed, BedStatus, ListingReport, ModerationAction, ModerationActionType, Resident } from '@/types';
import { buildRoomsFor } from '@/data/demoData';
import { newId } from '../ids';
import { ownsProperty, operatesProperty, propertyDenial, findProperty, propertyStaffIds, ERR } from '../permissions';
import { fail, nowIso, today, addMonths, periodOf, stayForResident, paymentFor, isLiveResident, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf, isPositiveMoney } from './helpers';

const OWNER_EDITABLE = new Set([
  'name', 'tagline', 'address', 'locality', 'city', 'genderType', 'monthlyRent', 'securityDeposit', 'roomTypes', 'amenities', 'foodOptions',
  'mealsIncluded', 'houseRules', 'distanceLandmarks', 'images', 'ownerName', 'ownerPhone', 'description', 'availableFrom', 'quietHours', 'featured',
]);
/** Derived by the store from the bed grid. Accepted in a patch but ignored. */
const DERIVED = new Set(['totalBeds', 'availableBeds']);

export const liveResidentsAt = (data: StoreData, propertyId: string) => data.residents.filter((r) => r.propertyId === propertyId && isLiveResident(r));

export function addProperty(data: StoreData, actorId: string | null, input: Omit<Property, 'id'>): OpResult<string> {
  const actor = guard(data, actorId, ['owner']); if (isFail(actor)) return actor;
  if (input.ownerId !== actor.id) return fail('You can only list properties under your own account.');
  if (!input.name.trim()) return fail('Enter a property name.');
  if (!isPositiveMoney(input.monthlyRent)) return fail('Enter a valid monthly rent.');
  if (!Number.isInteger(input.totalBeds) || input.totalBeds < 1 || input.totalBeds > 200) return fail('Total beds must be a whole number from 1 to 200.');
  if (!Number.isInteger(input.availableBeds) || input.availableBeds < 0 || input.availableBeds > input.totalBeds) return fail('Available beds must be between 0 and the total number of beds.');
  const id = newId('prop', idsOf(data.properties));
  const at = nowIso();
  const property: Property = { ...input, id, ownerId: actor.id, listingStatus: 'active', createdAt: at };
  // Seed the room and bed grid. Occupied beds get fictional demo residents so the new listing has something to manage.
  const built = buildRoomsFor(property, data.properties.length);
  const takenRes = new Set(data.residents.map((r) => r.id));
  const roomIds = new Set(data.rooms.map((r) => r.id));
  const residents: Resident[] = built.residents.filter((r) => !takenRes.has(r.id)).map((r) => {
    const inNotice = built.rooms.some((room) => room.beds.some((b) => b.residentId === r.id && b.status === 'notice'));
    return { ...r, status: inNotice ? ('notice' as const) : ('active' as const), checkInDate: today(), expectedCheckout: addMonths(today(), 6), deposit: property.securityDeposit };
  });
  const rooms = built.rooms.filter((r) => !roomIds.has(r.id));
  const stays = residents.map((r) => stayForResident(r, at, property.securityDeposit, undefined, `stay-${r.id}`));
  const payments = residents.map((r) => paymentFor(r, periodOf(today()), r.paid, { id: `pay-${r.id}-${periodOf(today())}` }));
  const next: StoreData = { ...data, properties: [property, ...data.properties], rooms: [...data.rooms, ...rooms], residents: [...data.residents, ...residents], stays: [...data.stays, ...stays], payments: [...data.payments, ...payments] };
  return done(next, id, { title: 'Property published', message: `${property.name} is now live and matching prospective tenants.`, type: 'success' });
}

export function updateProperty(data: StoreData, actorId: string | null, propertyId: string, patch: Partial<Property>): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'admin']); if (isFail(actor)) return actor;
  const p = findProperty(data, propertyId);
  if (!p) return fail(ERR.notFound);
  const keys = Object.keys(patch).filter((k) => !DERIVED.has(k));
  if (actor.role === 'admin') {
    if (keys.some((k) => k !== 'verified')) return fail('Admins can only approve or unverify a listing here.');
  } else {
    if (!ownsProperty(data, actor, propertyId)) return fail(propertyDenial(actor));
    const bad = keys.find((k) => !OWNER_EDITABLE.has(k));
    if (bad) return fail(`You cannot change "${bad}" on a listing.`);
  }
  const clean: Partial<Property> = {};
  for (const k of keys) (clean as Record<string, unknown>)[k] = (patch as Record<string, unknown>)[k];
  if ('monthlyRent' in clean && !isPositiveMoney(clean.monthlyRent)) return fail('Enter a valid monthly rent.');
  if ('securityDeposit' in clean && (typeof clean.securityDeposit !== 'number' || clean.securityDeposit < 0)) return fail('Enter a valid deposit.');
  if ('name' in clean && !String(clean.name).trim()) return fail('Enter a property name.');
  const properties = data.properties.map((x) => (x.id === propertyId ? { ...x, ...clean } : x));
  return done({ ...data, properties }, undefined, { title: 'Property updated', message: 'Changes saved and live in tenant discovery.', type: 'success' });
}

/**
 * Owner: archives the listing (hidden, history kept) but only once no bed is occupied.
 * Admin: removes it from public listings with a recorded reason. Nothing is ever hard-deleted.
 */
export function removeProperty(data: StoreData, actorId: string | null, propertyId: string, reason?: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'admin']); if (isFail(actor)) return actor;
  const p = findProperty(data, propertyId);
  if (!p) return fail(ERR.notFound);
  if (p.listingStatus === 'removed') return fail('This listing has already been removed.');
  const at = nowIso();
  if (actor.role === 'admin') {
    const why = (reason ?? '').trim();
    if (why.length < 5) return fail('Enter the reason for removing this listing.');
    const action: ModerationAction = { id: newId('mod', idsOf(data.moderationActions)), propertyId, adminId: actor.id, action: 'remove', reason: why, at };
    let next: StoreData = {
      ...data,
      properties: data.properties.map((x) => (x.id === propertyId ? { ...x, listingStatus: 'removed' as const, statusReason: why, statusBy: 'admin' as const, statusAt: at, archivedAt: at } : x)),
      moderationActions: [action, ...data.moderationActions],
    };
    next = notify(next, [p.ownerId], { type: 'moderation', title: 'Listing removed', body: `${p.name} was removed from public listings.`, refType: 'property', refId: propertyId });
    return done(next, undefined, { title: 'Listing removed', message: 'The listing is hidden. Its history is kept.', type: 'info' });
  }
  if (!ownsProperty(data, actor, propertyId)) return fail(propertyDenial(actor));
  const occupied = liveResidentsAt(data, propertyId).length;
  if (occupied > 0) return fail(`${occupied} bed${occupied === 1 ? ' is' : 's are'} still occupied. Check the residents out first, then remove the listing.`);
  const next: StoreData = { ...data, properties: data.properties.map((x) => (x.id === propertyId ? { ...x, listingStatus: 'removed' as const, archivedAt: at, statusReason: 'Removed by owner', statusBy: 'owner' as const, statusAt: at } : x)) };
  return done(next, undefined, { title: 'Property removed', message: `${p.name} was archived. Past records are kept.`, type: 'info' });
}

export interface ModerateInput { propertyId: string; reportId?: string; action: ModerationActionType; reason: string }

export function moderateListing(data: StoreData, actorId: string | null, input: ModerateInput): OpResult<string> {
  const actor = guard(data, actorId, ['admin']); if (isFail(actor)) return actor;
  const p = findProperty(data, input.propertyId);
  if (!p) return fail(ERR.notFound);
  const report = input.reportId ? data.listingReports.find((r) => r.id === input.reportId) : undefined;
  if (input.reportId && (!report || report.propertyId !== input.propertyId)) return fail('That report does not belong to this listing.');
  const reason = input.reason.trim();
  if (input.action !== 'review' && reason.length < 5) return fail('Enter a reason for this action.');
  if (reason.length > 1000) return fail('Keep the reason under 1000 characters.');
  if (report && ['closed', 'actioned'].includes(report.status) && ['review', 'request-info', 'close'].includes(input.action)) return fail('This report is already resolved.');
  if (input.action === 'restore' && p.listingStatus === 'active') return fail('This listing is already active.');
  if ((input.action === 'suspend') && p.listingStatus !== 'active') return fail('Only active listings can be suspended.');
  if (input.action === 'remove' && p.listingStatus === 'removed') return fail('This listing has already been removed.');
  const at = nowIso();
  const status: Record<ModerationActionType, ListingReport['status'] | null> = { review: 'under-review', 'request-info': 'info-requested', close: 'closed', suspend: 'actioned', remove: 'actioned', restore: 'closed' };
  let next = data;
  if (input.action === 'suspend' || input.action === 'remove' || input.action === 'restore') {
    const listingStatus = input.action === 'suspend' ? 'suspended' : input.action === 'remove' ? 'removed' : 'active';
    next = { ...next, properties: next.properties.map((x) => {
      if (x.id !== p.id) return x;
      // Restoring clears the status fields. Suspend and remove record the reason, the admin team and the time.
      if (input.action === 'restore') return { ...x, listingStatus, statusReason: undefined, statusBy: undefined, statusAt: undefined, archivedAt: undefined };
      return { ...x, listingStatus, statusReason: reason, statusBy: 'admin' as const, statusAt: at, archivedAt: input.action === 'remove' ? at : undefined };
    }) };
  }
  if (report && status[input.action]) {
    const adminMessage = (input.action === 'request-info' || input.action === 'close') && reason ? [{ at, from: 'admin' as const, text: reason }] : [];
    next = { ...next, listingReports: next.listingReports.map((r) => (r.id === report.id ? { ...r, status: status[input.action]!, adminNotes: reason || r.adminNotes, thread: [...(r.thread ?? []), ...adminMessage], updatedAt: at } : r)) };
  }
  const id = newId('mod', idsOf(data.moderationActions));
  next = { ...next, moderationActions: [{ id, reportId: report?.id, propertyId: p.id, adminId: actor.id, action: input.action, reason, at }, ...next.moderationActions] };
  if (input.action === 'suspend' || input.action === 'remove' || input.action === 'restore') {
    next = notify(next, [p.ownerId], { type: 'moderation', title: `Listing ${input.action === 'restore' ? 'restored' : input.action === 'suspend' ? 'suspended' : 'removed'}`, body: `${p.name}: ${reason}`, refType: 'property', refId: p.id });
  }
  if (report && (input.action === 'close' || input.action === 'request-info')) {
    next = notify(next, [report.reporterId], { type: 'moderation', title: input.action === 'close' ? 'Report closed' : 'More information needed', body: reason, refType: 'listing-report', refId: report.id, href: '/tenant/reports' });
  } else if (report && (input.action === 'suspend' || input.action === 'remove')) {
    next = notify(next, [report.reporterId], { type: 'moderation', title: 'Action taken on your report', body: `The listing you reported (${p.name}) was ${input.action === 'suspend' ? 'suspended' : 'removed'}. Thank you.`, refType: 'listing-report', refId: report.id, href: '/tenant/reports' });
  }
  return done(next, id, { title: 'Moderation recorded', message: 'The action was saved in the audit trail.', type: 'success' });
}

export interface ReportInput { propertyId: string; category: string; description: string; evidenceDocumentIds?: string[] }
const MAX_DESCRIPTION = 2000;

export function submitListingReport(data: StoreData, actorId: string | null, input: ReportInput): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const p = findProperty(data, input.propertyId);
  if (!p || (p.listingStatus ?? 'active') !== 'active') return fail(ERR.notFound);
  if (!input.category.trim()) return fail('Choose a reason for the report.');
  if (input.description.trim().length < 10) return fail('Describe the problem in at least 10 characters.');
  if (input.description.trim().length > MAX_DESCRIPTION) return fail(`Keep the description under ${MAX_DESCRIPTION} characters.`);
  const open = ['pending', 'under-review', 'info-requested'];
  if (data.listingReports.some((r) => r.reporterId === actor.id && r.propertyId === p.id && open.includes(r.status))) return fail('You already have an open report for this listing.');
  const evidence = input.evidenceDocumentIds ?? [];
  for (const did of evidence) if (!data.documents.some((d) => d.id === did && d.uploadedBy === actor.id)) return fail('Evidence must be a file you uploaded.');
  const id = newId('rep', idsOf(data.listingReports));
  const at = nowIso();
  const report: ListingReport = { id, propertyId: p.id, reporterId: actor.id, category: input.category.trim(), description: input.description.trim(), evidenceDocumentIds: evidence, status: 'pending', createdAt: at, updatedAt: at };
  const admins = data.accounts.filter((a) => a.role === 'admin' && a.status === 'active').map((a) => a.id);
  const next = notify({ ...data, listingReports: [report, ...data.listingReports] }, admins, { type: 'moderation', title: 'Listing report', body: `A report about ${p.name} is waiting for review.`, refType: 'listing-report', refId: id, href: `/admin/reports/${id}` });
  return done(next, id, { title: 'Report sent', message: 'Thank you. The platform admin will review this listing.', type: 'success' });
}

/** The reporter answers an information request (or adds detail) on their own open report. The admin is told. */
export function respondToReport(data: StoreData, actorId: string | null, reportId: string, text: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const r = data.listingReports.find((x) => x.id === reportId);
  if (!r || r.reporterId !== actor.id) return fail(ERR.notFound);
  if (!['pending', 'under-review', 'info-requested'].includes(r.status)) return fail('This report is already resolved.');
  const msg = text.trim();
  if (msg.length < 3) return fail('Write your reply first.');
  if (msg.length > MAX_DESCRIPTION) return fail(`Keep the reply under ${MAX_DESCRIPTION} characters.`);
  const at = nowIso();
  const listingReports = data.listingReports.map((x) => (x.id === r.id ? { ...x, status: x.status === 'info-requested' ? ('under-review' as const) : x.status, thread: [...(x.thread ?? []), { at, from: 'reporter' as const, text: msg }], updatedAt: at } : x));
  const admins = data.accounts.filter((a) => a.role === 'admin' && a.status === 'active').map((a) => a.id);
  const p = findProperty(data, r.propertyId);
  const next = notify({ ...data, listingReports }, admins, { type: 'moderation', title: 'Reporter replied', body: `New information on the report about ${p?.name ?? 'a listing'}.`, refType: 'listing-report', refId: r.id, href: `/admin/reports/${r.id}` });
  return done(next, undefined, { title: 'Reply sent', message: 'The platform admin will see your reply.', type: 'success' });
}

/* ------------------------- rooms and beds ------------------------- */

const bedOccupied = (data: StoreData, roomId: string, label: string) => data.residents.find((r) => isLiveResident(r) && r.roomId === roomId && r.bed === label);

export function addRoom(data: StoreData, actorId: string | null, input: { propertyId: string; roomNo: string; bedCount: number }): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  if (!operatesProperty(data, actor, input.propertyId)) return fail(propertyDenial(actor));
  const roomNo = input.roomNo.trim();
  if (!roomNo) return fail('Enter a room number.');
  if (!Number.isInteger(input.bedCount) || input.bedCount < 1 || input.bedCount > 8) return fail('A room can have 1 to 8 beds.');
  if (data.rooms.some((r) => r.propertyId === input.propertyId && !r.archived && r.roomNo === roomNo)) return fail(`Room ${roomNo} already exists in this property.`);
  const id = newId('room', idsOf(data.rooms));
  const beds: Bed[] = Array.from({ length: input.bedCount }, (_, i) => ({ label: String.fromCharCode(65 + i), status: 'vacant' as BedStatus }));
  const room: Room = { id, propertyId: input.propertyId, roomNo, beds };
  return done({ ...data, rooms: [...data.rooms, room] }, id, { title: 'Room added', message: `Room ${roomNo} has ${beds.length} vacant bed${beds.length === 1 ? '' : 's'}.`, type: 'success' });
}

export function archiveRoom(data: StoreData, actorId: string | null, roomId: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === roomId);
  if (!room) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const n = room.beds.filter((b) => !b.archived && bedOccupied(data, roomId, b.label)).length;
  if (n > 0) return fail(`Room ${room.roomNo} has ${n} occupied bed${n === 1 ? '' : 's'}. Check the residents out first.`);
  return done({ ...data, rooms: data.rooms.map((r) => (r.id === roomId ? { ...r, archived: true } : r)) }, undefined, { title: 'Room archived', message: `Room ${room.roomNo} is hidden. Its history is kept.`, type: 'info' });
}

export function addBed(data: StoreData, actorId: string | null, roomId: string, label?: string): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === roomId);
  if (!room || room.archived) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const live = room.beds.filter((b) => !b.archived);
  if (live.length >= 8) return fail('A room can have at most 8 beds.');
  const next = (label ?? String.fromCharCode(65 + room.beds.length)).trim().toUpperCase();
  if (!next || room.beds.some((b) => b.label === next)) return fail(`Bed ${next || ''} already exists in this room.`);
  const rooms = data.rooms.map((r) => (r.id === roomId ? { ...r, beds: [...r.beds, { label: next, status: 'vacant' as BedStatus }] } : r));
  return done({ ...data, rooms }, next, { title: 'Bed added', message: `Bed ${next} added to Room ${room.roomNo}.`, type: 'success' });
}

export function archiveBed(data: StoreData, actorId: string | null, roomId: string, label: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === roomId);
  const bed = room?.beds.find((b) => b.label === label && !b.archived);
  if (!room || !bed) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const who = bedOccupied(data, roomId, label);
  if (who) return fail(`Bed ${label} is occupied by ${who.name}. Check the resident out first.`);
  const rooms = data.rooms.map((r) => (r.id === roomId ? { ...r, beds: r.beds.map((b) => (b.label === label ? { ...b, archived: true } : b)) } : r));
  return done({ ...data, rooms }, undefined, { title: 'Bed archived', message: `Bed ${label} is hidden. Its history is kept.`, type: 'info' });
}

/**
 * Occupancy comes from allocations, so a bed cannot simply be flipped.
 * Allowed: occupied <-> notice for a bed with a resident. Freeing a bed means checking the resident out.
 */
export function setBedStatus(data: StoreData, actorId: string | null, roomId: string, label: string, status: BedStatus): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === roomId);
  const bed = room?.beds.find((b) => b.label === label && !b.archived);
  if (!room || !bed) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const who = bedOccupied(data, roomId, label);
  if (!who) return fail(status === 'vacant' ? `Bed ${label} is already vacant.` : 'Allocate a resident to occupy this bed.');
  if (status === 'vacant') return fail(`Bed ${label} is occupied by ${who.name}. Check the resident out to free it.`);
  const rs = status === 'notice' ? 'notice' : 'active';
  const residents = data.residents.map((r) => (r.id === who.id ? { ...r, status: rs as Resident['status'] } : r));
  const stays = data.stays.map((s) => (s.residentId === who.id && s.status !== 'checked-out' ? { ...s, status: rs as 'active' | 'notice' } : s));
  return done({ ...data, residents, stays }, undefined, { title: 'Bed updated', message: `Bed ${label} marked ${status}.`, type: 'info' });
}

export { propertyStaffIds };
