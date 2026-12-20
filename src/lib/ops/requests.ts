import type { StoreData, CheckoutRequest, RoommateChangeRequest } from '@/types';
import { newId } from '../ids';
import { operatesProperty, propertyDenial, propertyStaffIds, ERR } from '../permissions';
import { fail, nowIso, today, isLiveResident, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf, isIsoDay } from './helpers';
import { applyCheckout, applyMove, checkMoveTarget } from './residents';

const STAFF_REQUESTS = { owner: '/owner/resident-requests', manager: '/manager/resident-requests' };
const MAX_REASON = 500;

const liveResidentOf = (data: StoreData, accountId: string) => data.residents.find((r) => r.tenantId === accountId && isLiveResident(r));

/* ------------------------- checkout ------------------------- */

export function requestCheckout(data: StoreData, actorId: string | null, input: { reason: string; proposedDate: string }): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const r = liveResidentOf(data, actor.id);
  if (!r) return fail('You do not have an active stay to check out of.');
  if (input.reason.trim().length < 5) return fail('Tell us why you are leaving (at least 5 characters).');
  if (input.reason.trim().length > MAX_REASON) return fail(`Keep the reason under ${MAX_REASON} characters.`);
  if (!isIsoDay(input.proposedDate)) return fail('Choose a valid checkout date.');
  if (input.proposedDate < today()) return fail('The checkout date cannot be in the past.');
  if (r.checkInDate && input.proposedDate < r.checkInDate) return fail('The checkout date cannot be before your check-in date.');
  if (data.checkoutRequests.some((q) => q.residentId === r.id && q.status === 'pending')) return fail('You already have a pending checkout request.');
  const id = newId('co', idsOf(data.checkoutRequests));
  const req: CheckoutRequest = { id, residentId: r.id, stayId: r.stayId ?? data.stays.find((s) => s.residentId === r.id && s.status !== 'checked-out')?.id, propertyId: r.propertyId, tenantId: actor.id, reason: input.reason.trim(), proposedDate: input.proposedDate, status: 'pending', createdAt: nowIso() };
  const next = notify({ ...data, checkoutRequests: [req, ...data.checkoutRequests] }, propertyStaffIds(data, r.propertyId), { type: 'checkout', title: 'Checkout request', body: `${r.name} asked to check out on ${input.proposedDate}.`, refType: 'checkout', refId: id, href: STAFF_REQUESTS }, actor.id);
  return done(next, id, { title: 'Checkout requested', message: 'Your owner or manager will review the request.', type: 'success' });
}

/** Approving closes the stay on the proposed date and frees the bed. Documents, payments, complaints and reviews are kept. */
export function decideCheckout(data: StoreData, actorId: string | null, requestId: string, decision: 'approved' | 'rejected', note?: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const q = data.checkoutRequests.find((x) => x.id === requestId);
  if (!q) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, q.propertyId)) return fail(propertyDenial(actor));
  if (q.status !== 'pending') return fail('This request has already been decided.');
  if (decision === 'rejected' && !(note ?? '').trim()) return fail('Add a reason for rejecting the request.');
  const at = nowIso();
  let next: StoreData = data;
  if (decision === 'approved') {
    const r = data.residents.find((x) => x.id === q.residentId);
    if (!r || !isLiveResident(r)) return fail('This resident has already checked out.');
    next = applyCheckout(next, q.residentId, q.proposedDate);
  }
  next = { ...next, checkoutRequests: next.checkoutRequests.map((x) => (x.id === requestId ? { ...x, status: decision, decidedBy: actor.id, decidedAt: at, decisionNote: note?.trim() || undefined } : x)) };
  next = notify(next, [q.tenantId], { type: 'checkout', title: decision === 'approved' ? 'Checkout approved' : 'Checkout rejected', body: decision === 'approved' ? `Your checkout on ${q.proposedDate} was approved. Your stay details have moved to Previous PGs.` : `Your request was rejected: ${note?.trim()}`, refType: 'checkout', refId: q.id, href: decision === 'approved' ? `/tenant/resident/previous/${q.residentId}` : '/tenant/dashboard' }, actor.id);
  return done(next, undefined, { title: decision === 'approved' ? 'Checkout approved' : 'Checkout rejected', message: decision === 'approved' ? 'The bed is now vacant. The resident’s details moved to their Previous PGs.' : 'The resident was notified.', type: 'success' });
}

export function cancelCheckout(data: StoreData, actorId: string | null, requestId: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const q = data.checkoutRequests.find((x) => x.id === requestId);
  if (!q || q.tenantId !== actor.id) return fail(ERR.notFound);
  if (q.status !== 'pending') return fail('Only a pending request can be cancelled.');
  return done({ ...data, checkoutRequests: data.checkoutRequests.map((x) => (x.id === requestId ? { ...x, status: 'cancelled' as const } : x)) }, undefined, { title: 'Request cancelled', message: 'Your checkout request was cancelled.', type: 'info' });
}

/* ------------------------- roommate change ------------------------- */

export function requestRoommateChange(data: StoreData, actorId: string | null, input: { reason: string; preferredRoomId?: string; preferredBed?: string }): OpResult<string> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const r = liveResidentOf(data, actor.id);
  if (!r) return fail('You do not have an active stay.');
  if (input.reason.trim().length < 5) return fail('Tell us why you want a change (at least 5 characters).');
  if (input.reason.trim().length > MAX_REASON) return fail(`Keep the reason under ${MAX_REASON} characters.`);
  if ((r.status ?? 'active') === 'notice') return fail('You are on notice, so a roommate change is not available.');
  if (data.checkoutRequests.some((q) => q.residentId === r.id && q.status === 'pending')) return fail('You have a pending checkout request. Cancel it first if you would rather move to another bed.');
  if (data.roommateChangeRequests.some((q) => q.residentId === r.id && q.status === 'pending')) return fail('You already have a pending roommate-change request.');
  if (input.preferredRoomId) {
    const err = checkMoveTarget(data, r, input.preferredRoomId, input.preferredBed ?? '');
    if (err) return fail(err);
  }
  const id = newId('rc', idsOf(data.roommateChangeRequests));
  const req: RoommateChangeRequest = { id, residentId: r.id, propertyId: r.propertyId, tenantId: actor.id, reason: input.reason.trim(), preferredRoomId: input.preferredRoomId, preferredBed: input.preferredBed, status: 'pending', createdAt: nowIso() };
  const next = notify({ ...data, roommateChangeRequests: [req, ...data.roommateChangeRequests] }, propertyStaffIds(data, r.propertyId), { type: 'roommate-change', title: 'Roommate change request', body: `${r.name} asked for a roommate change.`, refType: 'roommate-change', refId: id, href: STAFF_REQUESTS }, actor.id);
  return done(next, id, { title: 'Request sent', message: 'Your owner or manager will review it.', type: 'success' });
}

export function decideRoommateChange(data: StoreData, actorId: string | null, requestId: string, decision: 'approved' | 'rejected', opts: { note?: string; roomId?: string; bedLabel?: string } = {}): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const q = data.roommateChangeRequests.find((x) => x.id === requestId);
  if (!q) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, q.propertyId)) return fail(propertyDenial(actor));
  if (q.status !== 'pending') return fail('This request has already been decided.');
  if (decision === 'rejected' && !(opts.note ?? '').trim()) return fail('Add a reason for rejecting the request.');
  let next: StoreData = data;
  if (decision === 'approved') {
    const r = data.residents.find((x) => x.id === q.residentId);
    if (!r || !isLiveResident(r)) return fail('This resident has already checked out.');
    const roomId = opts.roomId ?? q.preferredRoomId, bed = opts.bedLabel ?? q.preferredBed;
    if (!roomId || !bed) return fail('Choose an available bed to move the resident to.');
    const err = checkMoveTarget(data, r, roomId, bed); if (err) return fail(err);
    next = applyMove(next, q.residentId, roomId, bed);
  }
  next = { ...next, roommateChangeRequests: next.roommateChangeRequests.map((x) => (x.id === requestId ? { ...x, status: decision, decidedBy: actor.id, decidedAt: nowIso(), decisionNote: opts.note?.trim() || undefined } : x)) };
  next = notify(next, [q.tenantId], { type: 'roommate-change', title: decision === 'approved' ? 'Roommate change approved' : 'Roommate change rejected', body: decision === 'approved' ? 'You have been moved to your new bed.' : `Your request was rejected: ${opts.note?.trim()}`, refType: 'roommate-change', refId: q.id, href: '/tenant/resident' }, actor.id);
  return done(next, undefined, { title: decision === 'approved' ? 'Move approved' : 'Request rejected', message: decision === 'approved' ? 'The resident was moved and the old bed is vacant.' : 'The resident was notified.', type: 'success' });
}

export function cancelRoommateChange(data: StoreData, actorId: string | null, requestId: string): OpResult<void> {
  const actor = guard(data, actorId, ['tenant']); if (isFail(actor)) return actor;
  const q = data.roommateChangeRequests.find((x) => x.id === requestId);
  if (!q || q.tenantId !== actor.id) return fail(ERR.notFound);
  if (q.status !== 'pending') return fail('Only a pending request can be cancelled.');
  return done({ ...data, roommateChangeRequests: data.roommateChangeRequests.map((x) => (x.id === requestId ? { ...x, status: 'cancelled' as const } : x)) }, undefined, { title: 'Request cancelled', message: 'Your request was cancelled.', type: 'info' });
}
