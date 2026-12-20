import type { StoreData, BedOffer, OfferRoommate, MatchProfile } from '@/types';
import { newId } from '../ids';
import { operatesProperty, propertyDenial, findProperty, propertyStaffIds, ERR } from '../permissions';
import { fail, nowIso, today, addMonths, isLiveResident, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf, isIsoDay, isPositiveMoney } from './helpers';
import { allocateResident } from './residents';
import { candidateFromAccount, fitForBed } from '../bedFit';

/** How long a bed stays held while the tenant decides. */
export const OFFER_HOURS = 72;
const digits = (v: string) => v.replace(/\D/g, '');
const HREF = { tenant: '/tenant/bed-offers', owner: '/owner/bed-offers', manager: '/manager/bed-offers' };

export interface BedOfferInput {
  roomId: string; bedLabel: string; tenantId: string;
  rent?: number; deposit?: number; checkInDate?: string; durationMonths?: number; note?: string;
}

/**
 * Owner or manager offers one specific bed to a tenant. Nothing is allocated yet: the bed is only held,
 * so nobody else can take it, until the tenant confirms. The offer records which bed, the rent terms and who shares the room.
 */
export function createBedOffer(data: StoreData, actorId: string | null, input: BedOfferInput): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === input.roomId);
  if (!room || room.archived) return fail('Choose a room.');
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const property = findProperty(data, room.propertyId)!;
  if ((property.listingStatus ?? 'active') !== 'active') return fail('This listing is not active, so beds cannot be offered.');
  const bed = room.beds.find((b) => b.label === input.bedLabel && !b.archived);
  if (!bed) return fail(`Bed ${input.bedLabel} does not exist in Room ${room.roomNo}.`);
  const holder = data.residents.find((r) => isLiveResident(r) && r.roomId === room.id && r.bed === bed.label);
  if (holder) return fail(`Bed ${bed.label} in Room ${room.roomNo} is already taken.`);
  const hold = data.bedOffers.find((o) => o.status === 'pending' && o.roomId === room.id && o.bedLabel === bed.label);
  if (hold) return fail(`Bed ${bed.label} in Room ${room.roomNo} is already held for ${hold.tenantName}, waiting for their confirmation.`);

  const tenant = data.accounts.find((a) => a.id === input.tenantId);
  if (!tenant || tenant.role !== 'tenant' || tenant.status !== 'active') return fail('Choose a tenant with an active RoomSync account.');
  if (data.residents.some((r) => isLiveResident(r) && r.tenantId === tenant.id && r.propertyId === property.id)) return fail(`${tenant.name} already stays at ${property.name}. A person can stay at several properties, but in only one bed per property.`);
  if (data.bedOffers.some((o) => o.status === 'pending' && o.tenantId === tenant.id && o.propertyId === property.id)) return fail(`${tenant.name} already has an open bed offer at ${property.name}. Cancel it first to offer a different bed.`);

  const rent = input.rent ?? property.monthlyRent;
  if (!isPositiveMoney(rent)) return fail('Enter a valid monthly rent.');
  const deposit = input.deposit ?? property.securityDeposit;
  if (typeof deposit !== 'number' || deposit < 0) return fail('Enter a valid deposit.');
  const checkIn = input.checkInDate || today();
  if (!isIsoDay(checkIn) || checkIn < today()) return fail('Choose a check-in date that is today or later.');
  const months = input.durationMonths ?? 6;
  if (!Number.isInteger(months) || months < 1 || months > 60) return fail('Expected duration must be 1 to 60 months.');

  const roommates: OfferRoommate[] = data.residents.filter((r) => isLiveResident(r) && r.roomId === room.id).map((r) => ({
    firstName: r.name.trim().split(/\s+/)[0], occupation: r.occupation, food: r.foodPreference, sleep: r.sleepSchedule, cleanliness: r.cleanliness,
  }));
  const score = fitForBed(candidateFromAccount(tenant), room, bed, data.residents, property, rent);
  const at = nowIso();
  const id = newId('offer', idsOf(data.bedOffers));
  const offer: BedOffer = {
    id, enquiryId: data.enquiries.find((e) => e.tenantId === tenant.id && e.propertyId === property.id && !e.archived && ['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled'].includes(e.status))?.id, propertyId: property.id, propertyName: property.name, roomId: room.id, roomNo: room.roomNo, bedLabel: bed.label,
    tenantId: tenant.id, tenantName: tenant.name, offeredBy: actor.id, offeredByName: actor.name,
    rent, deposit, checkInDate: checkIn, durationMonths: months, note: input.note?.trim() ? input.note.trim().slice(0, 300) : undefined,
    fitScore: score?.total, fitNotes: score ? [...score.pros.slice(0, 2), ...score.concerns.slice(0, 2)] : [],
    roommates, status: 'pending', createdAt: at, expiresAt: new Date(Date.parse(at) + OFFER_HOURS * 3600000).toISOString(),
  };
  let next: StoreData = { ...data, bedOffers: [offer, ...data.bedOffers] };
  next = notify(next, [tenant.id], { type: 'bed-offer', title: 'A bed is held for you', body: `${property.name} has held Room ${room.roomNo}, Bed ${bed.label} for you. Confirm within ${OFFER_HOURS / 24} days to take it.`, refType: 'bed-offer', refId: id, href: HREF }, actor.id);
  next = notify(next, propertyStaffIds(data, property.id), { type: 'bed-offer', title: 'Bed offer sent', body: `${actor.name} offered Room ${room.roomNo}, Bed ${bed.label} to ${tenant.name}. Waiting for their confirmation.`, refType: 'bed-offer', refId: id, href: HREF }, actor.id);
  return done(next, id, { title: 'Offer sent', message: `Bed ${bed.label} in Room ${room.roomNo} is held for ${tenant.name}. It is allocated only when they confirm.`, type: 'success' });
}

export interface AcceptOfferInput { emergencyContact: string; occupation?: string; institution?: string }

/** The tenant confirms. Only now is the resident, stay and first rent record created and the bed marked occupied. */
export function acceptBedOffer(data: StoreData, actorId: string | null, offerId: string, input: AcceptOfferInput): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const offer = data.bedOffers.find((o) => o.id === offerId && o.tenantId === actor.id);
  if (!offer) return fail(ERR.notFound);
  if (offer.status !== 'pending') return fail(offer.status === 'expired' ? 'This offer has expired. Ask the property to send a new one.' : `This offer is already ${offer.status}.`);
  if (Date.parse(offer.expiresAt) < Date.now()) return fail('This offer has expired. Ask the property to send a new one.');
  if (digits(input.emergencyContact).length < 8) return fail('Enter an emergency contact number so the property can reach someone if needed.');
  const acct = data.accounts.find((a) => a.id === actor.id)!;
  const m: MatchProfile | undefined = acct.matchProfile;
  const res = allocateResident(data, offer.offeredBy, {
    roomId: offer.roomId, bedLabel: offer.bedLabel, rent: offer.rent, deposit: offer.deposit, checkInDate: offer.checkInDate,
    expectedCheckout: addMonths(offer.checkInDate, offer.durationMonths), allowHeldOfferId: offer.id,
    person: {
      name: acct.name, phone: acct.phone, email: acct.email, tenantId: acct.id, emergencyContact: input.emergencyContact.trim(),
      occupation: input.occupation?.trim() || m?.occupation, institution: input.institution?.trim() || m?.collegeOrWorkplace,
      foodPreference: m?.foodPreference, sleepSchedule: m?.sleepSchedule, cleanliness: m?.cleanliness, noiseTolerance: m?.noiseTolerance, socialHabit: m?.socialHabit, smokingPreference: m?.smokingPreference,
    },
  });
  if (!res.ok) return res;
  let next: StoreData = { ...res.data, bedOffers: res.data.bedOffers.map((o) => (o.id === offer.id ? { ...o, status: 'accepted' as const, decidedAt: nowIso(), residentId: res.value } : o)) };
  // Their enquiry at this property is finished: the bed is allocated.
  const doneAt = nowIso();
  next = { ...next, enquiries: next.enquiries.map((e) => (e.tenantId === actor.id && e.propertyId === offer.propertyId && ['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled'].includes(e.status)
    ? { ...e, status: 'completed' as const, updatedAt: doneAt, timeline: [...(e.timeline ?? []), { at: doneAt, by: actor.name, role: 'tenant' as const, status: 'completed' as const, note: `Bed allocated: Room ${offer.roomNo}, Bed ${offer.bedLabel}.` }] } : e)) };
  next = notify(next, propertyStaffIds(next, offer.propertyId), { type: 'bed-offer', title: 'Bed confirmed', body: `${actor.name} confirmed Room ${offer.roomNo}, Bed ${offer.bedLabel} at ${offer.propertyName}. The bed is now allocated.`, refType: 'bed-offer', refId: offer.id, href: HREF }, actor.id);
  return done(next, res.value, { title: 'Bed confirmed', message: `You now stay at ${offer.propertyName}, Room ${offer.roomNo}, Bed ${offer.bedLabel}. Find it under Staying at PG.`, type: 'success' });
}

export function declineBedOffer(data: StoreData, actorId: string | null, offerId: string, reason?: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const offer = data.bedOffers.find((o) => o.id === offerId && o.tenantId === actor.id);
  if (!offer) return fail(ERR.notFound);
  if (offer.status !== 'pending') return fail(`This offer is already ${offer.status}.`);
  const why = reason?.trim().slice(0, 300) || undefined;
  let next: StoreData = { ...data, bedOffers: data.bedOffers.map((o) => (o.id === offer.id ? { ...o, status: 'declined' as const, decidedAt: nowIso(), declineReason: why } : o)) };
  next = notify(next, propertyStaffIds(next, offer.propertyId), { type: 'bed-offer', title: 'Bed offer declined', body: `${actor.name} declined Room ${offer.roomNo}, Bed ${offer.bedLabel}.${why ? ` Reason: ${why}` : ''} The bed is free again.`, refType: 'bed-offer', refId: offer.id, href: HREF }, actor.id);
  return done(next, undefined, { title: 'Offer declined', message: 'The bed has been released.', type: 'info' });
}

/** Owner or manager withdraws an offer that is still waiting for the tenant. */
export function cancelBedOffer(data: StoreData, actorId: string | null, offerId: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const offer = data.bedOffers.find((o) => o.id === offerId);
  if (!offer) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, offer.propertyId)) return fail(propertyDenial(actor));
  if (offer.status !== 'pending') return fail(`This offer is already ${offer.status}.`);
  let next: StoreData = { ...data, bedOffers: data.bedOffers.map((o) => (o.id === offer.id ? { ...o, status: 'cancelled' as const, decidedAt: nowIso() } : o)) };
  next = notify(next, [offer.tenantId], { type: 'bed-offer', title: 'Bed offer withdrawn', body: `${offer.propertyName} withdrew the offer for Room ${offer.roomNo}, Bed ${offer.bedLabel}.`, refType: 'bed-offer', refId: offer.id, href: HREF }, actor.id);
  return done(next, undefined, { title: 'Offer withdrawn', message: 'The bed is free again.', type: 'info' });
}
