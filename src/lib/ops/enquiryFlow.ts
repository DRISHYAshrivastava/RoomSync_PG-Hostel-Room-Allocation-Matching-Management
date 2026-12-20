// The steps that sit between "enquiry sent" and "bed allocated": asking for a call, asking for a bed,
// asking for changes to an offer, and the staff answer to that (revising the offer).
import type { StoreData, Enquiry, EnquiryMessage, EnquiryEvent, BedOffer, UserRole } from '@/types';
import { newId } from '../ids';
import { operatesProperty, propertyDenial, propertyStaffIds, ERR } from '../permissions';
import { fail, nowIso, today, isLiveResident, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, isIsoDay, isPositiveMoney } from './helpers';
import { isOpenEnquiry } from './enquiries';

const STAFF_ENQ = (id: string) => ({ owner: `/owner/requests/${id}`, manager: `/manager/enquiries/${id}` });
const STAFF_OFFERS = (q: string) => ({ owner: `/owner/bed-offers${q}`, manager: `/manager/bed-offers${q}` });

/** Is this enquiry's tenant already a live resident of the enquiry's property? Then the enquiry is finished business. */
export const tenantStaysHere = (data: Pick<StoreData, 'residents'>, e: Pick<Enquiry, 'tenantId' | 'propertyId'>) =>
  data.residents.some((r) => isLiveResident(r) && r.tenantId === e.tenantId && r.propertyId === e.propertyId);

const addMsg = (e: Enquiry, m: Omit<EnquiryMessage, 'id'>): Enquiry => ({ ...e, thread: [...(e.thread ?? []), { ...m, id: newId('em', (e.thread ?? []).map((x) => x.id)) }], updatedAt: m.at });
const addEvent = (e: Enquiry, ev: EnquiryEvent): Enquiry => ({ ...e, timeline: [...(e.timeline ?? []), ev], updatedAt: ev.at });
const replace = (data: StoreData, e: Enquiry): StoreData => ({ ...data, enquiries: data.enquiries.map((x) => (x.id === e.id ? e : x)) });

/** The tenant asks the property team to phone them. It appears in the chat and as a notification. */
export function requestCall(data: StoreData, actorId: string | null, enquiryId: string, note?: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const r = { actor };
  const e = data.enquiries.find((x) => x.id === enquiryId && x.tenantId === r.actor.id);
  if (!e || e.archived) return fail(ERR.notFound);
  if (!isOpenEnquiry(e)) return fail('This enquiry is closed.');
  const at = nowIso();
  const body = note?.trim() ? `Please call me. ${note.trim().slice(0, 300)}` : 'Please call me on my number.';
  let next = replace(data, addMsg(e, { senderId: r.actor.id, senderName: r.actor.name, role: 'tenant', body, at, kind: 'call-request' }));
  next = notify(next, propertyStaffIds(data, e.propertyId), { type: 'enquiry', title: 'Call requested', body: `${e.tenantName} asked for a call about ${e.propertyName}.`, refType: 'enquiry', refId: e.id, href: STAFF_ENQ(e.id) }, r.actor.id);
  return done(next, undefined, { title: 'Call requested', message: 'The property team will phone you on your registered number.', type: 'success' });
}

/** The tenant asks for a bed to be allocated. The owner or manager then picks the bed and sends an offer. */
export function requestBedAllocation(data: StoreData, actorId: string | null, enquiryId: string, note?: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const r = { actor };
  const e = data.enquiries.find((x) => x.id === enquiryId && x.tenantId === r.actor.id);
  if (!e || e.archived) return fail(ERR.notFound);
  if (!isOpenEnquiry(e)) return fail('This enquiry is closed.');
  if (e.bedRequest) return fail('You already asked for a bed. The property team will send you an offer.');
  if (tenantStaysHere(data, e)) return fail('You already stay at this property.');
  if (data.bedOffers.some((o) => o.status === 'pending' && o.tenantId === r.actor.id && o.propertyId === e.propertyId)) return fail('You already have a bed offer here. Open Bed Offers.');
  const at = nowIso();
  const text = note?.trim().slice(0, 300);
  let upd = addEvent({ ...e, bedRequest: { at, ...(text ? { note: text } : {}) } }, { at, by: r.actor.name, role: 'tenant' as UserRole, note: `Bed allocation requested${text ? `: ${text}` : ''}` });
  upd = addMsg(upd, { senderId: r.actor.id, senderName: r.actor.name, role: 'tenant', body: `I would like a bed to be allocated.${text ? ` ${text}` : ''}`, at, kind: 'bed-request' });
  const next = notify(replace(data, upd), propertyStaffIds(data, e.propertyId), { type: 'bed-offer', title: 'Bed allocation requested', body: `${e.tenantName} asked for a bed at ${e.propertyName}. Pick a bed and send an offer.`, refType: 'enquiry', refId: e.id, href: STAFF_OFFERS(`?enquiry=${e.id}`) }, r.actor.id);
  return done(next, undefined, { title: 'Bed requested', message: 'The owner or manager will choose a bed and send you an offer.', type: 'success' });
}

/** The tenant is not happy with something in the offer (rent, date, bed). The bed stays held while staff answer. */
export function requestOfferChange(data: StoreData, actorId: string | null, offerId: string, note: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const r = { actor };
  const o = data.bedOffers.find((x) => x.id === offerId && x.tenantId === r.actor.id);
  if (!o) return fail(ERR.notFound);
  if (o.status !== 'pending') return fail(`This offer is already ${o.status}.`);
  const text = note.trim().slice(0, 400);
  if (text.length < 5) return fail('Tell the property what you would like changed.');
  const at = nowIso();
  let next: StoreData = { ...data, bedOffers: data.bedOffers.map((x) => (x.id === o.id ? { ...x, changeRequest: { note: text, at } } : x)) };
  const enq = o.enquiryId ? next.enquiries.find((e) => e.id === o.enquiryId) : undefined;
  if (enq) next = replace(next, addMsg(enq, { senderId: r.actor.id, senderName: r.actor.name, role: 'tenant', body: `Change request for Room ${o.roomNo}, Bed ${o.bedLabel}: ${text}`, at, kind: 'offer-change' }));
  next = notify(next, propertyStaffIds(data, o.propertyId), { type: 'bed-offer', title: 'Tenant asked for changes', body: `${o.tenantName} asked to change the offer for Room ${o.roomNo}, Bed ${o.bedLabel}: ${text.slice(0, 80)}`, refType: 'bed-offer', refId: o.id, href: STAFF_OFFERS('') }, r.actor.id);
  return done(next, undefined, { title: 'Change request sent', message: 'The owner and manager were told. Your bed stays held meanwhile.', type: 'success' });
}

export interface ReviseOfferInput { rent?: number; deposit?: number; checkInDate?: string; durationMonths?: number; note?: string }

/** Staff answer a change request (or just adjust terms): the offer is updated, the hold is extended and the tenant is told. */
export function reviseBedOffer(data: StoreData, actorId: string | null, offerId: string, input: ReviseOfferInput): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const o = data.bedOffers.find((x) => x.id === offerId);
  if (!o) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, o.propertyId)) return fail(propertyDenial(actor));
  if (o.status !== 'pending') return fail(`This offer is already ${o.status}.`);
  const rent = input.rent ?? o.rent, deposit = input.deposit ?? o.deposit, checkIn = input.checkInDate ?? o.checkInDate, months = input.durationMonths ?? o.durationMonths;
  if (!isPositiveMoney(rent)) return fail('Enter a valid monthly rent.');
  if (typeof deposit !== 'number' || deposit < 0) return fail('Enter a valid deposit.');
  if (!isIsoDay(checkIn) || checkIn < today()) return fail('Choose a check-in date that is today or later.');
  if (!Number.isInteger(months) || months < 1 || months > 60) return fail('Expected duration must be 1 to 60 months.');
  const at = nowIso();
  const note = input.note !== undefined ? (input.note.trim().slice(0, 300) || undefined) : o.note;
  const revised: BedOffer = { ...o, rent, deposit, checkInDate: checkIn, durationMonths: months, note, revisedAt: at, expiresAt: new Date(Date.parse(at) + 72 * 3600000).toISOString(), changeRequest: o.changeRequest ? { ...o.changeRequest, resolvedAt: at } : undefined };
  let next: StoreData = { ...data, bedOffers: data.bedOffers.map((x) => (x.id === o.id ? revised : x)) };
  const enq = o.enquiryId ? next.enquiries.find((e) => e.id === o.enquiryId) : undefined;
  if (enq) next = replace(next, addMsg(enq, { senderId: actor.id, senderName: actor.name, role: actor.role, body: `Offer updated: ₹${rent.toLocaleString('en-IN')}/month, deposit ₹${deposit.toLocaleString('en-IN')}, move in ${checkIn} for ${months} months.`, at }));
  next = notify(next, [o.tenantId], { type: 'bed-offer', title: 'Your bed offer was updated', body: `${o.propertyName}: Room ${o.roomNo}, Bed ${o.bedLabel}. Please check the new terms and confirm.`, refType: 'bed-offer', refId: o.id, href: '/tenant/bed-offers' }, actor.id);
  return done(next, undefined, { title: 'Offer updated', message: 'The tenant was told and the hold now runs for 3 more days.', type: 'success' });
}
