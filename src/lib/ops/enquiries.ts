// Enquiry operations. One shared Enquiry record is read by the tenant, the owner and the assigned manager:
// status, timeline, conversation thread, visit details, owner response and rejection reason all live on it.
import type { StoreData, Enquiry, EnquiryEvent, EnquiryMessage, EnquiryStatus, UserRole, VisitPreference } from '@/types';
import { newId } from '../ids';
import { operatesProperty, propertyDenial, findProperty, propertyStaffIds, ERR, type Actor } from '../permissions';
import { fail, nowIso, today, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf, isIsoDay } from './helpers';

export type NewEnquiry = Omit<Enquiry, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'archived' | 'archivedAt' | 'timeline' | 'thread'>;

/** Statuses in which an enquiry is still being worked on. */
export const OPEN_ENQUIRY: EnquiryStatus[] = ['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled'];
export const CLOSED_ENQUIRY: EnquiryStatus[] = ['rejected', 'completed', 'withdrawn'];
export const isOpenEnquiry = (e: Pick<Enquiry, 'status'>) => OPEN_ENQUIRY.includes(e.status);

const MAX_TEXT = 1000;
const ev = (actor: Pick<Actor, 'name' | 'role'>, note: string, status?: EnquiryStatus): EnquiryEvent => ({ at: nowIso(), by: actor.name, role: actor.role as UserRole, status, note });
const withEvent = (e: Enquiry, event: EnquiryEvent): Enquiry => ({ ...e, timeline: [...(e.timeline ?? []), event], updatedAt: event.at });
const replace = (data: StoreData, e: Enquiry): StoreData => ({ ...data, enquiries: data.enquiries.map((x) => (x.id === e.id ? e : x)) });

export function addEnquiry(data: StoreData, actorId: string | null, input: NewEnquiry): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  if (input.tenantId !== actor.id) return fail('You can only send enquiries from your own account.');
  const p = findProperty(data, input.propertyId);
  if (!p || (p.listingStatus ?? 'active') !== 'active') return fail('This listing is not available for enquiries.');
  if (data.enquiries.some((e) => e.tenantId === actor.id && e.propertyId === p.id && isOpenEnquiry(e))) return fail('You already have an open enquiry for this property.');
  if (!input.message.trim()) return fail('Write a short message to the host.');
  if (input.preferredVisit && !isIsoDay(input.preferredVisit.date)) return fail('Choose a valid visit date.');
  const id = newId('enq', idsOf(data.enquiries));
  const now = nowIso();
  const enquiry: Enquiry = {
    ...input, message: input.message.trim().slice(0, MAX_TEXT), ownerId: p.ownerId, ownerName: p.ownerName, propertyName: p.name, id, status: 'pending', createdAt: now, updatedAt: now,
    timeline: [{ at: now, by: actor.name, role: 'tenant', status: 'pending', note: 'Enquiry sent' }], thread: [],
  };
  const next = notify({ ...data, enquiries: [enquiry, ...data.enquiries] }, propertyStaffIds(data, p.id), { type: 'enquiry', title: 'New enquiry', body: `${enquiry.tenantName} asked about ${p.name}.`, refType: 'enquiry', refId: id, href: { owner: `/owner/requests/${id}`, manager: `/manager/enquiries/${id}` } }, actor.id);
  return done(next, id, { title: 'Enquiry sent', message: `Your enquiry for ${p.name} has been delivered to ${p.ownerName}.`, type: 'success' });
}

const STATUS_LABEL = (s: EnquiryStatus, visit?: string): string => ({
  pending: 'Marked as pending', viewed: 'Marked as viewed', accepted: 'Accepted. The tenant will see the update.', rejected: 'Declined.',
  'visit-scheduled': `Visit scheduled for ${visit || 'the upcoming slot'}`, rescheduled: `Visit rescheduled to ${visit || 'a new slot'}`,
  completed: 'Marked as completed and bed allocated.', withdrawn: 'Withdrawn',
}[s]);

/** Owner or assigned manager opens an enquiry: a pending one becomes "viewed" and the tenant is told. Safe to call again. */
export function markEnquiryViewed(data: StoreData, actorId: string | null, enquiryId: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, e.propertyId, true)) return fail(propertyDenial(actor));
  if (e.status !== 'pending') return done(data, undefined);
  const event = ev(actor, 'Viewed by the property team', 'viewed');
  const next = notify(replace(data, { ...withEvent(e, event), status: 'viewed', viewedAt: event.at }), [e.tenantId], { type: 'enquiry', title: 'Enquiry viewed', body: `${e.propertyName}: the property team has read your enquiry.`, refType: 'enquiry', refId: e.id, href: `/tenant/requests/${e.id}` }, actor.id);
  return done(next, undefined);
}

/**
 * Owner / manager moves an enquiry forward. `note` is the reply the tenant sees (owner response) and is REQUIRED
 * when declining (it becomes the rejection reason). Scheduling a visit on an enquiry that already has one is a reschedule.
 */
export function updateEnquiryStatus(data: StoreData, actorId: string | null, enquiryId: string, status: EnquiryStatus, visitDate?: string, note?: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e || (e.archived && e.status !== 'withdrawn')) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, e.propertyId, true)) return fail(propertyDenial(actor));
  if (CLOSED_ENQUIRY.includes(e.status)) return fail('This enquiry is closed and can no longer change.');
  if (status === 'withdrawn') return fail('Only the tenant can withdraw an enquiry.');
  const text = (note ?? '').trim().slice(0, MAX_TEXT);
  if (status === 'rejected' && text.length < 3) return fail('Add a reason for declining the enquiry.');
  let target = status;
  if (status === 'visit-scheduled') {
    const slot = (visitDate ?? '').trim() || e.visitDate;
    if (!slot) return fail('Choose a visit date and time.');
    if (['visit-scheduled', 'rescheduled'].includes(e.status) && slot !== e.visitDate) target = 'rescheduled';
    visitDate = slot;
  }
  const label = STATUS_LABEL(target, visitDate);
  const event = ev(actor, text ? `${label} ${text}` : label, target);
  let upd: Enquiry = { ...withEvent(e, event), status: target, visitDate: visitDate || e.visitDate };
  if (target === 'viewed') upd.viewedAt = event.at;
  if (target === 'rejected') upd = { ...upd, rejectionReason: text, ownerResponse: text };
  else if (text) upd = { ...upd, ownerResponse: text };
  const next = notify(replace(data, upd), [e.tenantId], { type: ['visit-scheduled', 'rescheduled'].includes(target) ? 'visit' : 'enquiry', title: 'Enquiry update', body: `${e.propertyName}: ${label}${target === 'rejected' ? ` Reason: ${text}` : ''}`, refType: 'enquiry', refId: e.id, href: `/tenant/requests/${e.id}` }, actor.id);
  return done(next, undefined, { title: 'Enquiry updated', message: label, type: 'success' });
}

/** Tenant withdraws their own enquiry where allowed. It is kept (status "withdrawn", archived), never deleted. */
export function cancelEnquiry(data: StoreData, actorId: string | null, enquiryId: string, reason?: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e || (e.archived && e.status !== 'withdrawn')) return fail(ERR.notFound);
  if (e.tenantId !== actor.id) return fail('You can only withdraw your own enquiries.');
  if (e.status === 'withdrawn') return fail('This enquiry was already withdrawn.');
  if (!isOpenEnquiry(e)) return fail(e.status === 'completed' ? 'A bed was already allocated from this enquiry, so it cannot be withdrawn.' : 'A declined enquiry is already closed.');
  const why = (reason ?? '').trim().slice(0, 300);
  const event = ev(actor, why ? `Withdrawn by the tenant: ${why}` : 'Withdrawn by the tenant', 'withdrawn');
  const upd: Enquiry = { ...withEvent(e, event), status: 'withdrawn', archived: true, archivedAt: event.at, withdrawnAt: event.at, withdrawReason: why || undefined };
  const next = notify(replace(data, upd), propertyStaffIds(data, e.propertyId), { type: 'enquiry', title: 'Enquiry withdrawn', body: `${e.tenantName} withdrew the enquiry for ${e.propertyName}.`, refType: 'enquiry', refId: e.id, href: { owner: `/owner/requests/${e.id}`, manager: `/manager/enquiries/${e.id}` } }, actor.id);
  return done(next, undefined, { title: 'Enquiry withdrawn', message: 'Your enquiry was withdrawn. It stays in your history.', type: 'info' });
}

/** Tenant changes the preferred visit slot or move-in date while the enquiry is open. A confirmed slot is not changed here: the team reschedules it. */
export function updateVisitPreference(data: StoreData, actorId: string | null, enquiryId: string, input: { date?: string; time?: string; note?: string; moveInDate?: string }): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e || (e.archived && e.status !== 'withdrawn')) return fail(ERR.notFound);
  if (e.tenantId !== actor.id) return fail('You can only change your own enquiries.');
  if (!isOpenEnquiry(e)) return fail('This enquiry is closed, so visit details can no longer change.');
  const patch: Partial<Enquiry> = {};
  const parts: string[] = [];
  if (input.date !== undefined || input.time !== undefined || input.note !== undefined) {
    const date = input.date ?? e.preferredVisit?.date;
    if (!date || !isIsoDay(date)) return fail('Choose a valid visit date.');
    if (date < today()) return fail('The visit date cannot be in the past.');
    const pref: VisitPreference = { date, time: input.time?.trim().slice(0, 30) || undefined, note: input.note?.trim().slice(0, 300) || undefined };
    patch.preferredVisit = pref;
    parts.push(`preferred visit ${pref.date}${pref.time ? ` at ${pref.time}` : ''}`);
  }
  if (input.moveInDate !== undefined) {
    if (!isIsoDay(input.moveInDate)) return fail('Choose a valid move-in date.');
    patch.preferredMoveInDate = input.moveInDate; parts.push(`move-in ${input.moveInDate}`);
  }
  if (!parts.length) return fail('Nothing to change.');
  const hasSlot = ['visit-scheduled', 'rescheduled'].includes(e.status);
  const event = ev(actor, `Tenant updated ${parts.join(' and ')}${hasSlot ? '. Please confirm a new slot if this changes the visit.' : '.'}`);
  const next = notify(replace(data, { ...withEvent(e, event), ...patch }), propertyStaffIds(data, e.propertyId), { type: 'visit', title: 'Visit details changed', body: `${e.tenantName} updated the ${parts.join(' and ')} for ${e.propertyName}.`, refType: 'enquiry', refId: e.id, href: { owner: `/owner/requests/${e.id}`, manager: `/manager/enquiries/${e.id}` } }, actor.id);
  return done(next, undefined, { title: 'Visit details saved', message: 'The property team was told about the change.', type: 'success' });
}

/** Message in the enquiry thread, from the tenant or from the owner / assigned manager. Not allowed once the enquiry is closed. */
export function sendEnquiryMessage(data: StoreData, actorId: string | null, enquiryId: string, body: string, attachmentIds: string[] = []): OpResult<string> {
  const actor = guard(data, actorId, ['tenant', 'owner', 'manager']); if (isFail(actor)) return actor;
  const e = data.enquiries.find((x) => x.id === enquiryId);
  if (!e || (e.archived && e.status !== 'withdrawn')) return fail(ERR.notFound);
  if (actor.role === 'tenant' ? e.tenantId !== actor.id : !operatesProperty(data, actor, e.propertyId, true)) return fail(actor.role === 'tenant' ? ERR.notFound : propertyDenial(actor));
  if (CLOSED_ENQUIRY.includes(e.status)) return fail('This enquiry is closed. Start a new enquiry to talk about it again.');
  const text = body.trim();
  if (!text && attachmentIds.length === 0) return fail('Write a message or attach a file.');
  if (text.length > MAX_TEXT) return fail(`Messages can be up to ${MAX_TEXT} characters.`);
  if (attachmentIds.length > 5) return fail('You can attach up to 5 files per message.');
  for (const did of attachmentIds) if (!data.documents.some((d) => d.id === did && d.uploadedBy === actor.id && d.category === 'attachment')) return fail('Attach only files you just uploaded.');
  const id = newId('em', (e.thread ?? []).map((m) => m.id));
  const msg: EnquiryMessage = { id, senderId: actor.id, senderName: actor.name, role: actor.role, body: text, at: nowIso(), ...(attachmentIds.length ? { attachmentIds } : {}) };
  const upd: Enquiry = { ...e, thread: [...(e.thread ?? []), msg], updatedAt: msg.at };
  const toTenant = actor.role !== 'tenant';
  const next = notify(replace(data, upd), toTenant ? [e.tenantId] : propertyStaffIds(data, e.propertyId), { type: 'enquiry', title: 'New enquiry message', body: `${actor.name}: ${text ? text.slice(0, 80) : `sent ${attachmentIds.length} attachment${attachmentIds.length > 1 ? 's' : ''}`}`, refType: 'enquiry', refId: e.id, href: toTenant ? `/tenant/requests/${e.id}` : { owner: `/owner/requests/${e.id}`, manager: `/manager/enquiries/${e.id}` } }, actor.id);
  return done(next, id);
}

/** Timeline for display. Enquiries saved before timelines existed are rebuilt from their real dates. */
export function enquiryTimeline(e: Enquiry): EnquiryEvent[] {
  if (e.timeline?.length) return e.timeline;
  const out: EnquiryEvent[] = [{ at: e.createdAt, by: e.tenantName, role: 'tenant', status: 'pending', note: 'Enquiry sent' }];
  if (e.status !== 'pending') out.push({ at: e.updatedAt, by: e.ownerName, role: 'owner', status: e.status, note: STATUS_LABEL(e.status, e.visitDate) });
  return out;
}
