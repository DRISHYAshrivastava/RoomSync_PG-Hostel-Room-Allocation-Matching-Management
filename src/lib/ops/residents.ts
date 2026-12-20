import type { StoreData, Resident, PaymentRecord, RoommateProfile } from '@/types';
import { newId } from '../ids';
import { operatesProperty, ownsResidentRecord, propertyDenial, findProperty, propertyStaffIds, ERR, type Actor } from '../permissions';
import { fail, nowIso, today, addMonths, periodOf, stayForResident, paymentFor, payStatusFor, isLiveResident, type OpResult } from '../storeCore';
import { demoPhone } from '../phone';
import { DEMO_PASSWORD } from '@/data/demoData';
import type { Account } from '@/types';
import { done, guard, isFail, notify, idsOf, isIsoDay, isPositiveMoney, emailOk } from './helpers';

export interface PersonInput {
  name: string; phone?: string; email?: string; occupation?: string; institution?: string;
  tenantId?: string; sourceId?: string; emergencyContact?: string;
  foodPreference?: Resident['foodPreference']; sleepSchedule?: Resident['sleepSchedule']; cleanliness?: Resident['cleanliness'];
  noiseTolerance?: Resident['noiseTolerance']; socialHabit?: Resident['socialHabit']; smokingPreference?: Resident['smokingPreference'];
}
export interface AllocateInput {
  roomId: string; bedLabel: string; person: PersonInput;
  rent?: number; deposit?: number; checkInDate?: string; expectedCheckout?: string; notes?: string;
  /** Set only when a tenant confirms a bed offer: lets that one allocation use the bed its own offer is holding. */
  allowHeldOfferId?: string;
}

const hasMask = (s?: string) => !s || /x/i.test(s);

/**
 * Registers a resident into one vacant bed. Refuses a bed that is already allocated or held for someone else's
 * offer, and refuses a person who already stays at this same property (same account, source profile or email).
 */
export function allocateResident(data: StoreData, actorId: string | null, input: AllocateInput): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === input.roomId);
  if (!room || room.archived) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const property = findProperty(data, room.propertyId)!;
  const bed = room.beds.find((b) => b.label === input.bedLabel && !b.archived);
  if (!bed) return fail(`Bed ${input.bedLabel} does not exist in Room ${room.roomNo}.`);
  const holder = data.residents.find((r) => isLiveResident(r) && r.roomId === room.id && r.bed === bed.label);
  if (holder) return fail(`Bed ${bed.label} in Room ${room.roomNo} is already allocated to ${holder.name}.`);
  const hold = data.bedOffers.find((o) => o.status === 'pending' && o.roomId === room.id && o.bedLabel === bed.label && o.id !== input.allowHeldOfferId);
  if (hold) return fail(`Bed ${bed.label} in Room ${room.roomNo} is held for ${hold.tenantName} until they confirm an offer.`);

  const p = input.person;
  const name = p.name.trim();
  if (name.length < 2) return fail('Enter the resident\'s name.');
  if (p.email && !emailOk(p.email.trim())) return fail('Enter a valid email address.');
  if (p.tenantId) {
    const acc = data.accounts.find((a) => a.id === p.tenantId);
    if (!acc || acc.role !== 'tenant' || acc.status === 'archived') return fail('That tenant account does not exist.');
  }
  const email = p.email?.trim().toLowerCase();
  // One person can stay at several properties at once (even of the same owner), but only in one bed per property.
  const dup = data.residents.find((r) => isLiveResident(r) && r.propertyId === property.id && (
    (p.tenantId && r.tenantId === p.tenantId) || (p.sourceId && r.id === p.sourceId) ||
    (email && r.email?.toLowerCase() === email) ||
    (!hasMask(p.phone) && !hasMask(r.phone) && r.phone === p.phone && r.name.toLowerCase() === name.toLowerCase())));
  if (dup) return fail(`${dup.name} already stays at ${property.name} (${dup.roomNo}${dup.bed}). One person can stay at several properties, but only in one bed per property.`);

  const rent = input.rent ?? property.monthlyRent;
  if (!isPositiveMoney(rent)) return fail('Enter a valid monthly rent.');
  const deposit = input.deposit ?? property.securityDeposit;
  if (typeof deposit !== 'number' || deposit < 0) return fail('Enter a valid deposit.');
  const checkIn = input.checkInDate ?? today();
  if (!isIsoDay(checkIn)) return fail('Enter a valid check-in date.');
  if (input.expectedCheckout && (!isIsoDay(input.expectedCheckout) || input.expectedCheckout < checkIn)) return fail('Expected checkout must be on or after check-in.');

  const at = nowIso();
  const id = newId('res', idsOf(data.residents));
  const resident: Resident = {
    id, propertyId: property.id, name, phone: p.phone?.trim() || '', occupation: p.occupation || 'Student', institution: p.institution || '',
    roomId: room.id, roomNo: room.roomNo, bed: bed.label, rent, paid: 0, proof: 'none',
    docs: { agreement: false, idProof: false, deposit: false, emergency: !!p.emergencyContact },
    foodPreference: p.foodPreference ?? 'no-preference', sleepSchedule: p.sleepSchedule ?? 'flexible', cleanliness: p.cleanliness ?? 'moderately-particular',
    noiseTolerance: p.noiseTolerance ?? 'moderate', socialHabit: p.socialHabit ?? 'balanced', smokingPreference: p.smokingPreference ?? 'non-smoking',
    tenantId: p.tenantId, status: 'active', email, emergencyContact: p.emergencyContact, deposit, checkInDate: checkIn,
    expectedCheckout: input.expectedCheckout ?? addMonths(checkIn, 6),
    notes: input.notes?.trim() ? input.notes.trim().slice(0, 500) : undefined,
  };
  const stay = stayForResident({ ...resident }, at, deposit, idsOf(data.stays));
  resident.stayId = stay.id;
  const payment = paymentFor(resident, periodOf(checkIn > today() ? checkIn : today()), 0, { existingIds: idsOf(data.payments), dueDate: checkIn });
  let next: StoreData = { ...data, residents: [...data.residents, resident], stays: [...data.stays, stay], payments: [...data.payments, { ...payment, status: payStatusFor(payment, today()) }] };
  next = notify(next, [p.tenantId], { type: 'system', title: 'Bed allocated', body: `You were allocated Room ${room.roomNo}, Bed ${bed.label} at ${property.name}.`, refType: 'stay', refId: stay.id, href: '/tenant/resident' }, actor.id);
  return done(next, id, { title: 'Bed allocated', message: `${name} now occupies Room ${room.roomNo}, Bed ${bed.label}.`, type: 'success' });
}

export interface RegisterResidentInput {
  name: string; email: string; phone: string; emergencyContact: string; occupation: string; institution?: string;
  roomId: string; bedLabel: string; rent?: number; deposit?: number; checkInDate?: string; durationMonths: number; notes?: string;
}
export interface RegisterResidentResult { residentId: string; accountId: string; accountCreated: boolean }

const digitsOf = (v: string) => v.replace(/\D/g, '');

/**
 * Owner or manager registers a resident by hand. One step, all or nothing:
 *  1. checks the room belongs to a property the actor operates and the bed is free;
 *  2. checks for duplicates (email, phone, an existing live stay);
 *  3. creates the resident's tenant account, or links the existing tenant account with that email;
 *  4. allocates the bed, which creates the stay and the first rent record and re-derives occupancy everywhere.
 * If any check fails nothing is created: no half-registered resident and no orphan account.
 */
export function registerResident(data: StoreData, actorId: string | null, input: RegisterResidentInput): OpResult<RegisterResidentResult> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const room = data.rooms.find((r) => r.id === input.roomId);
  if (!room || room.archived) return fail('Choose a room.');
  if (!operatesProperty(data, actor, room.propertyId)) return fail(propertyDenial(actor));
  const name = input.name.trim(), email = input.email.trim().toLowerCase(), phone = input.phone.trim(), emergency = input.emergencyContact.trim();
  if (name.length < 2) return fail('Enter the resident\'s name.');
  if (!emailOk(email)) return fail('Enter a valid email address.');
  if (digitsOf(phone).length < 8) return fail('Enter a valid phone number.');
  if (digitsOf(emergency).length < 8) return fail('Enter an emergency contact number.');
  if (!Number.isInteger(input.durationMonths) || input.durationMonths < 1 || input.durationMonths > 60) return fail('Expected duration must be 1 to 60 months.');
  if (!input.bedLabel) return fail('Choose an available bed.');
  const checkIn = input.checkInDate || today();
  if (!isIsoDay(checkIn)) return fail('Enter a valid check-in date.');

  // Duplicate accounts
  const existing = data.accounts.find((a) => a.email.toLowerCase() === email);
  if (existing && existing.role !== 'tenant') return fail(`This email already belongs to a ${existing.role} account. Use the resident's own email.`);
  if (existing?.status === 'archived') return fail('That account was removed from the platform. Use a different email.');
  if (existing?.status === 'suspended') return fail('That account is suspended. Use a different email.');
  if (!existing && data.managerRegistrations.some((r) => r.status === 'pending' && r.email.toLowerCase() === email)) return fail('This email has a pending manager request. Use a different email.');
  const samePhone = data.accounts.find((a) => a.id !== existing?.id && a.status !== 'archived' && digitsOf(a.phone) === digitsOf(phone) && digitsOf(phone).length >= 8);
  if (samePhone) return fail('This phone number already belongs to another account.');

  let base = data;
  let accountId = existing?.id ?? '';
  let accountCreated = false;
  if (!existing) {
    accountId = newId('ten', idsOf(data.accounts));
    const account: Account = { id: accountId, email, password: DEMO_PASSWORD, name, role: 'tenant', phone, status: 'active', createdAt: nowIso() };
    base = { ...data, accounts: [...data.accounts, account] };
    accountCreated = true;
  }
  const res = allocateResident(base, actorId, {
    roomId: room.id, bedLabel: input.bedLabel, rent: input.rent, deposit: input.deposit, checkInDate: checkIn,
    expectedCheckout: addMonths(checkIn, input.durationMonths), notes: input.notes,
    person: { name, phone, email, occupation: input.occupation, institution: input.institution, tenantId: accountId, emergencyContact: emergency },
  });
  if (!res.ok) return res;
  const property = findProperty(data, room.propertyId)!;
  return {
    ok: true, data: res.data, value: { residentId: res.value, accountId, accountCreated },
    toast: {
      title: 'Resident registered',
      message: `${name} now occupies Room ${room.roomNo}, Bed ${input.bedLabel} at ${property.name}. ${accountCreated ? `Sign-in: ${email} with the demo password (${DEMO_PASSWORD}).` : 'Linked to their existing RoomSync account.'}`,
      type: 'success',
    },
  };
}

/** Allocation from a roommate-match candidate (the existing Allocation panel). */
export function allocateBed(data: StoreData, actorId: string | null, roomId: string, bedLabel: string, c: RoommateProfile): OpResult<string> {
  return allocateResident(data, actorId, {
    roomId, bedLabel, rent: undefined, /* property rent applies; the candidate budget is only a matching signal */
    person: { name: c.name, phone: demoPhone(c.id), occupation: c.occupation, institution: c.collegeOrWorkplace, sourceId: c.id,
      foodPreference: c.foodPreference, sleepSchedule: c.sleepSchedule, cleanliness: c.cleanliness, noiseTolerance: c.noiseTolerance, socialHabit: c.socialHabit, smokingPreference: c.smokingPreference },
  });
}

const OPERATOR_FIELDS = new Set(['name', 'phone', 'email', 'occupation', 'institution', 'emergencyContact', 'rent', 'deposit', 'expectedCheckout', 'paid', 'proof', 'docs',
  'foodPreference', 'sleepSchedule', 'cleanliness', 'noiseTolerance', 'socialHabit', 'smokingPreference']);
const SELF_FIELDS = new Set(['phone', 'email', 'emergencyContact', 'proof', 'docs']);

/** The payment record that a legacy "paid" amount maps to: the latest period for this resident. */
function currentPayment(data: StoreData, residentId: string): PaymentRecord | undefined {
  return data.payments.filter((p) => p.residentId === residentId).sort((a, b) => b.period.localeCompare(a.period))[0];
}

export function updateResident(data: StoreData, actorId: string | null, residentId: string, patch: Partial<Resident>): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager', 'tenant']); if (isFail(actor)) return actor;
  const r = data.residents.find((x) => x.id === residentId);
  if (!r) return fail(ERR.notFound);
  if (!isLiveResident(r)) return fail('This stay is archived and can no longer be edited.');
  const keys = Object.keys(patch);
  if (actor.role === 'tenant') {
    if (!ownsResidentRecord(actor, r)) return fail('You can only update your own record.');
    const bad = keys.find((k) => !SELF_FIELDS.has(k));
    if (bad) return fail(`You cannot change "${bad}".`);
    if (patch.proof !== undefined && patch.proof !== 'uploaded') return fail('You can only upload a payment proof. Your manager verifies it.');
    if (patch.docs) for (const [k, v] of Object.entries(patch.docs)) if (v === false && (r.docs as Record<string, boolean>)[k]) return fail('You cannot mark a document as missing.');
  } else {
    if (!operatesProperty(data, actor, r.propertyId)) return fail(propertyDenial(actor));
    const bad = keys.find((k) => !OPERATOR_FIELDS.has(k));
    if (bad) return fail(`"${bad}" cannot be edited here. Use allocation, move or checkout instead.`);
  }
  if (patch.rent !== undefined && !isPositiveMoney(patch.rent)) return fail('Enter a valid monthly rent.');
  if (patch.paid !== undefined && (typeof patch.paid !== 'number' || patch.paid < 0 || patch.paid > (patch.rent ?? r.rent))) return fail('Paid amount must be between 0 and the rent.');
  if (patch.name !== undefined && patch.name.trim().length < 2) return fail('Enter the resident\'s name.');

  const merged: Resident = { ...r, ...patch, docs: { ...r.docs, ...(patch.docs ?? {}) } };
  let next: StoreData = { ...data, residents: data.residents.map((x) => (x.id === residentId ? merged : x)) };

  if (patch.paid !== undefined || patch.rent !== undefined) {
    const cur = currentPayment(next, residentId);
    const at = today();
    if (cur) {
      const paidAmount = patch.paid ?? cur.paidAmount;
      const amount = patch.rent !== undefined ? patch.rent : cur.amount;
      const updated: PaymentRecord = { ...cur, amount, paidAmount, paidDate: paidAmount > 0 ? cur.paidDate ?? at : undefined };
      updated.status = payStatusFor(updated, at);
      if (updated.status === 'paid' && !updated.receiptId) updated.receiptId = newId('RCP', idsOf(next.payments), 8).toUpperCase();
      next = { ...next, payments: next.payments.map((p) => (p.id === cur.id ? updated : p)) };
    }
  }
  if (patch.rent !== undefined) next = { ...next, stays: next.stays.map((s) => (s.residentId === residentId && s.status !== 'checked-out' ? { ...s, rent: patch.rent! } : s)) };
  if (patch.proof === 'uploaded' && actor.role === 'tenant') {
    next = notify(next, propertyStaffIds(next, r.propertyId), { type: 'rent', title: 'Payment proof uploaded', body: `${r.name} uploaded a payment proof.`, refType: 'resident', refId: r.id, href: '/manager/residents' }, actor.id);
  }
  if (patch.proof === 'verified' && actor.role !== 'tenant') {
    next = notify(next, [r.tenantId], { type: 'rent', title: 'Payment verified', body: 'Your rent payment was verified.', refType: 'resident', refId: r.id, href: '/tenant/resident' }, actor.id);
  }
  return done(next, undefined);
}

/** Closes a live stay. Shared by direct checkout and approved checkout requests. History is kept. */
export function applyCheckout(data: StoreData, residentId: string, actualDate: string): StoreData {
  const at = nowIso();
  const residents = data.residents.map((x) => (x.id === residentId ? { ...x, status: 'checked-out' as const, archivedAt: at } : x));
  const stays = data.stays.map((s) => (s.residentId === residentId && s.status !== 'checked-out' ? { ...s, status: 'checked-out' as const, actualCheckout: actualDate } : s));
  const rooms = data.rooms.map((room) => ({ ...room, beds: room.beds.map((b) => (b.residentId === residentId ? { label: b.label, status: 'vacant' as const } : b)) }));
  const cancelled = (list: { residentId: string; status: string }[]) => list.map((q) => (q.residentId === residentId && q.status === 'pending' ? { ...q, status: 'cancelled' } : q));
  return {
    ...data, residents, stays, rooms,
    checkoutRequests: cancelled(data.checkoutRequests) as StoreData['checkoutRequests'],
    roommateChangeRequests: cancelled(data.roommateChangeRequests) as StoreData['roommateChangeRequests'],
  };
}

/** Owner/manager checks a resident out. The resident record, stay, payments, documents, complaints and reviews are all kept. */
export function checkOutResident(data: StoreData, actorId: string | null, residentId: string, opts: { actualDate?: string } = {}): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const r = data.residents.find((x) => x.id === residentId);
  if (!r) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, r.propertyId)) return fail(propertyDenial(actor));
  if (!isLiveResident(r)) return fail('This resident has already checked out.');
  const date = opts.actualDate ?? today();
  if (!isIsoDay(date)) return fail('Enter a valid checkout date.');
  let next = applyCheckout(data, residentId, date);
  next = notify(next, [r.tenantId], { type: 'checkout', title: 'Checked out', body: 'Your stay was closed. Your documents and payment history are kept.', refType: 'resident', refId: r.id, href: '/tenant/dashboard' }, actor.id);
  return done(next, undefined, { title: 'Resident checked out', message: `${r.name}'s bed is now vacant. Their records are kept.`, type: 'info' });
}

/** Moves a live resident to another vacant bed in the same property (used for approved roommate changes). */
export function applyMove(data: StoreData, residentId: string, roomId: string, bedLabel: string): StoreData {
  const room = data.rooms.find((x) => x.id === roomId)!;
  const r = data.residents.find((x) => x.id === residentId)!;
  const residents = data.residents.map((x) => (x.id === residentId ? { ...x, roomId, roomNo: room.roomNo, bed: bedLabel } : x));
  const stays = data.stays.map((s) => (s.residentId === residentId && s.status !== 'checked-out'
    ? { ...s, roomId, roomNo: room.roomNo, bed: bedLabel, previousBeds: [...(s.previousBeds ?? []), { roomNo: r.roomNo, bed: r.bed, until: today() }] } : s));
  const rooms = data.rooms.map((rm) => ({ ...rm, beds: rm.beds.map((b) => (b.residentId === residentId ? { label: b.label, status: 'vacant' as const } : b)) }));
  return { ...data, residents, stays, rooms };
}

export function checkMoveTarget(data: StoreData, r: Resident, roomId: string, bedLabel: string): string | null {
  const room = data.rooms.find((x) => x.id === roomId);
  if (!room || room.archived || room.propertyId !== r.propertyId) return 'Choose a room in the same property.';
  const bed = room.beds.find((b) => b.label === bedLabel && !b.archived);
  if (!bed) return `Bed ${bedLabel} does not exist in Room ${room.roomNo}.`;
  const holder = data.residents.find((x) => isLiveResident(x) && x.roomId === roomId && x.bed === bedLabel);
  if (holder) return `Bed ${bedLabel} in Room ${room.roomNo} is already allocated to ${holder.name}.`;
  return null;
}

export function moveResident(data: StoreData, actorId: string | null, residentId: string, roomId: string, bedLabel: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const r = data.residents.find((x) => x.id === residentId);
  if (!r) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, r.propertyId)) return fail(propertyDenial(actor));
  if (!isLiveResident(r)) return fail('This resident has already checked out.');
  const err = checkMoveTarget(data, r, roomId, bedLabel); if (err) return fail(err);
  const next = notify(applyMove(data, residentId, roomId, bedLabel), [r.tenantId], { type: 'roommate-change', title: 'Bed changed', body: 'You have been moved to a new bed.', refType: 'resident', refId: r.id, href: '/tenant/resident' }, actor.id);
  return done(next, undefined, { title: 'Resident moved', message: `${r.name} moved to the new bed.`, type: 'success' });
}

/* ------------------------- rent ------------------------- */

export function addPaymentDue(data: StoreData, actorId: string | null, input: { residentId: string; period: string; amount?: number; dueDate?: string; note?: string }): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const r = data.residents.find((x) => x.id === input.residentId);
  if (!r) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, r.propertyId)) return fail(propertyDenial(actor));
  if (!/^\d{4}-\d{2}$/.test(input.period)) return fail('Use a month like 2026-12.');
  if (data.payments.some((p) => p.residentId === r.id && p.period === input.period)) return fail(`A rent record for ${input.period} already exists.`);
  const base = paymentFor(r, input.period, 0, { existingIds: idsOf(data.payments), dueDate: input.dueDate });
  const rec: PaymentRecord = { ...base, amount: input.amount ?? r.rent, note: input.note };
  rec.status = payStatusFor(rec, today());
  return done({ ...data, payments: [...data.payments, rec] }, rec.id, { title: 'Rent record added', message: `Rent for ${input.period} is now due.`, type: 'info' });
}

/** Records a MOCK payment. No real money moves: this prototype has no payment processing. */
export function recordPayment(data: StoreData, actorId: string | null, paymentId: string, input: { amount: number; note?: string; paidDate?: string }): OpResult<string | undefined> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const pay = data.payments.find((p) => p.id === paymentId);
  if (!pay) return fail(ERR.notFound);
  if (!operatesProperty(data, actor, pay.propertyId)) return fail(propertyDenial(actor));
  if (!isPositiveMoney(input.amount)) return fail('Enter an amount greater than zero.');
  const balance = pay.amount - pay.paidAmount;
  if (input.amount > balance) return fail(`The amount is more than the balance of ${balance}.`);
  const paidDate = input.paidDate ?? today();
  if (!isIsoDay(paidDate)) return fail('Enter a valid payment date.');
  const paidAmount = pay.paidAmount + input.amount;
  const updated: PaymentRecord = { ...pay, paidAmount, paidDate, note: input.note ?? pay.note, recordedBy: actor.id };
  updated.status = payStatusFor(updated, today());
  if (updated.status === 'paid' && !updated.receiptId) updated.receiptId = newId('RCP', idsOf(data.payments), 8).toUpperCase();
  let next: StoreData = { ...data, payments: data.payments.map((p) => (p.id === paymentId ? updated : p)) };
  const latest = currentPayment(next, pay.residentId);
  if (latest && latest.id === paymentId) next = { ...next, residents: next.residents.map((r) => (r.id === pay.residentId ? { ...r, paid: paidAmount } : r)) };
  next = notify(next, [pay.tenantId], { type: 'rent', title: 'Payment recorded', body: `A demo payment was recorded for ${pay.period}.`, refType: 'payment', refId: pay.id, href: '/tenant/resident' }, actor.id);
  return done(next, updated.receiptId, { title: 'Payment recorded (demo)', message: 'This is a demo record. No real payment was made.', type: 'success' });
}

export type { Actor };
