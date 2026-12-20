import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { foodBadge, summarizeReviews } from '@/lib/mess';
import { bedChoices, candidateFromAccount } from '@/lib/bedFit';

const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: { ok: boolean; error?: string }, p?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (p && !r.ok) assert.match(r.error ?? '', p); };

const OWNER = 'owner-rajesh';
const TENANT = 'tenant-demo';
function vacant(d: StoreData, propertyId: string) {
  for (const room of d.rooms) if (room.propertyId === propertyId && !room.archived) for (const b of room.beds) if (b.status === 'vacant' && !b.archived) return { roomId: room.id, label: b.label };
  throw new Error(`no vacant bed in ${propertyId}`);
}
const otherProperty = (d: StoreData) => d.properties.find((p) => p.ownerId === OWNER && p.id !== d.residents.find((r) => r.tenantId === TENANT)!.propertyId && d.rooms.some((r) => r.propertyId === p.id && r.beds.some((b) => b.status === 'vacant')))!;

describe('bed offers: nothing is allocated until the tenant confirms', () => {
  test('an offer holds the bed but allocates nobody', () => {
    const d0 = buildSeedStore(); const p = otherProperty(d0); const bed = vacant(d0, p.id);
    const before = d0.residents.length;
    const o = ok(ops.createBedOffer(d0, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT }));
    assert.equal(o.data.residents.length, before, 'no resident is created by the offer');
    const held = o.data.rooms.find((r) => r.id === bed.roomId)!.beds.find((b) => b.label === bed.label)!;
    assert.equal(held.status, 'held');
    assert.ok(o.data.notifications.some((n) => n.recipientId === TENANT && n.type === 'bed-offer'), 'the tenant is told');
    // a held bed cannot be given to anyone else
    mustFail(ops.allocateResident(o.data, OWNER, { roomId: bed.roomId, bedLabel: bed.label, person: { name: 'Walk In', phone: '+91 90000 77711', email: 'walkin@example.test' } }), /held for/);
    mustFail(ops.createBedOffer(o.data, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT }), /already held/);
  });

  test('the tenant confirms: only then the bed is allocated, even though they already stay elsewhere', () => {
    const d0 = buildSeedStore(); const p = otherProperty(d0); const bed = vacant(d0, p.id);
    const o = ok(ops.createBedOffer(d0, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT, rent: 7000, durationMonths: 4 }));
    mustFail(ops.acceptBedOffer(o.data, TENANT, o.value, { emergencyContact: '12' }), /emergency contact/);
    const a = ok(ops.acceptBedOffer(o.data, TENANT, o.value, { emergencyContact: '+91 90000 12345' }));
    const mine = a.data.residents.filter((r) => r.tenantId === TENANT && (r.status ?? 'active') !== 'checked-out');
    assert.equal(mine.length, 2, 'one tenant now stays at two properties at once');
    assert.notEqual(mine[0].propertyId, mine[1].propertyId);
    const res = a.data.residents.find((r) => r.id === a.value)!;
    assert.equal(res.rent, 7000);
    assert.equal(a.data.bedOffers.find((x) => x.id === o.value)!.status, 'accepted');
    assert.equal(a.data.rooms.find((r) => r.id === bed.roomId)!.beds.find((b) => b.label === bed.label)!.status, 'occupied');
    assert.ok(a.data.notifications.some((n) => n.recipientId === OWNER && n.title === 'Bed confirmed'), 'the owner is told it was confirmed');
    mustFail(ops.acceptBedOffer(a.data, TENANT, o.value, { emergencyContact: '+91 90000 12345' }), /already accepted/);
  });

  test('declining or withdrawing frees the bed again; others cannot answer your offer', () => {
    const d0 = buildSeedStore(); const p = otherProperty(d0); const bed = vacant(d0, p.id);
    const o = ok(ops.createBedOffer(d0, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT }));
    mustFail(ops.declineBedOffer(o.data, OWNER, o.value), /permission/);
    const dec = ok(ops.declineBedOffer(o.data, TENANT, o.value, 'Found another place'));
    assert.equal(dec.data.rooms.find((r) => r.id === bed.roomId)!.beds.find((b) => b.label === bed.label)!.status, 'vacant');
    const again = ok(ops.createBedOffer(dec.data, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT }));
    const wd = ok(ops.cancelBedOffer(again.data, OWNER, again.value));
    assert.equal(wd.data.bedOffers.find((x) => x.id === again.value)!.status, 'cancelled');
    assert.equal(wd.data.rooms.find((r) => r.id === bed.roomId)!.beds.find((b) => b.label === bed.label)!.status, 'vacant');
  });

  test('an unanswered offer expires and the bed is released', () => {
    const d0 = buildSeedStore(); const p = otherProperty(d0); const bed = vacant(d0, p.id);
    const o = ok(ops.createBedOffer(d0, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT }));
    const stale = { ...o.data, bedOffers: o.data.bedOffers.map((x) => ({ ...x, expiresAt: new Date(Date.now() - 1000).toISOString() })) };
    const r = ops.recompute(stale);
    assert.equal(r.bedOffers[0].status, 'expired');
    assert.equal(r.rooms.find((x) => x.id === bed.roomId)!.beds.find((b) => b.label === bed.label)!.status, 'vacant');
    mustFail(ops.acceptBedOffer(r, TENANT, o.value, { emergencyContact: '+91 90000 12345' }), /expired/);
  });

  test('refuses a second bed in the same property, a second open offer, and other owners', () => {
    const d0 = buildSeedStore();
    const home = d0.residents.find((r) => r.tenantId === TENANT)!.propertyId;
    const bed = vacant(d0, home);
    mustFail(ops.createBedOffer(d0, OWNER, { roomId: bed.roomId, bedLabel: bed.label, tenantId: TENANT }), /already stays at/);
    const p = otherProperty(d0); const b2 = vacant(d0, p.id);
    mustFail(ops.createBedOffer(d0, 'owner-priya', { roomId: b2.roomId, bedLabel: b2.label, tenantId: TENANT }), /./);
  });

  test('beds are ranked by fit using the tenant\'s saved lifestyle', () => {
    const d = buildSeedStore(); const p = otherProperty(d);
    const acc = d.accounts.find((a) => a.id === TENANT)!;
    assert.ok(acc.matchProfile, 'the demo tenant has a match profile');
    const choices = bedChoices(p, d.rooms, d.residents, candidateFromAccount(acc));
    assert.ok(choices.length > 0);
    const scored = choices.filter((c) => c.score);
    assert.ok(scored.length > 0 && scored.every((c, i, a) => i === 0 || !a[i - 1].score || !c.score || a[i - 1].score!.eligible !== c.score.eligible || a[i - 1].score!.total >= c.score.total), 'best fit comes first');
  });
});

describe('same tenant in several properties', () => {
  test('the same person can live at different properties of the same owner, but not twice in one', () => {
    const d0 = buildSeedStore();
    const ps = d0.properties.filter((p) => p.ownerId === OWNER);
    const person = { name: 'Multi Stay', phone: '+91 90000 66611', email: 'multi@example.test' };
    const b1 = vacant(d0, ps[0].id);
    const a = ok(ops.allocateResident(d0, OWNER, { roomId: b1.roomId, bedLabel: b1.label, person }));
    const b2 = vacant(a.data, ps[1].id);
    const b = ok(ops.allocateResident(a.data, OWNER, { roomId: b2.roomId, bedLabel: b2.label, person }));
    assert.equal(b.data.residents.filter((r) => r.email === 'multi@example.test').length, 2);
    const b3 = vacant(b.data, ps[0].id);
    mustFail(ops.allocateResident(b.data, OWNER, { roomId: b3.roomId, bedLabel: b3.label, person }), /already stays at/);
  });
});

describe('mess and food', () => {
  test('food badge: mess with diet type, or an explicit no-food message', () => {
    assert.equal(foodBadge({ mealsIncluded: true, foodOptions: 'vegetarian' }).label, 'Pure Veg Mess');
    assert.equal(foodBadge({ mealsIncluded: true, foodOptions: 'both-allowed' }).label, 'Veg & Non-Veg Mess');
    assert.equal(foodBadge({ mealsIncluded: true, foodOptions: 'non-vegetarian' }).label, 'Non-Veg Mess');
    assert.equal(foodBadge({ mealsIncluded: false, foodOptions: 'both-allowed' }).label, 'No food provided');
    assert.match(foodBadge({ mealsIncluded: false, foodOptions: 'self-cooking' }).label, /No mess/);
  });
  test('seed: every mess property has a menu', () => {
    const d = buildSeedStore();
    for (const p of d.properties.filter((x) => x.mealsIncluded)) assert.ok(d.messMenus.some((m) => m.propertyId === p.id), p.name);
  });
  test('only the hostel (its owner or manager) can save the menu; residents are told', () => {
    const d0 = buildSeedStore();
    const home = d0.residents.find((r) => r.tenantId === TENANT)!.propertyId;
    const days = structuredClone(d0.messMenus.find((m) => m.propertyId === home)!.days); days.mon.lunch = 'Special thali';
    const base = { mealsIncluded: true, foodOptions: 'vegetarian' as const, mess: { meals: ['breakfast', 'lunch', 'dinner'] as ('breakfast' | 'lunch' | 'dinner')[] }, menu: days };
    mustFail(ops.saveMess(d0, TENANT, home, base), /./);
    mustFail(ops.saveMess(d0, 'owner-priya', home, base), /./);
    const s = ok(ops.saveMess(d0, OWNER, home, base));
    assert.equal(s.data.messMenus.find((m) => m.propertyId === home)!.days.mon.lunch, 'Special thali');
    assert.ok(s.data.notifications.some((n) => n.recipientId === TENANT && n.type === 'mess'));
    mustFail(ops.saveMess(d0, OWNER, home, { ...base, mess: { meals: [] } }), /at least one meal/);
    const off = ok(ops.saveMess(d0, OWNER, home, { mealsIncluded: false, foodOptions: 'self-cooking' }));
    assert.equal(foodBadge(off.data.properties.find((p) => p.id === home)!).mess, false);
  });
  test('only a current resident reviews the mess, once, and can update it', () => {
    const d0 = buildSeedStore();
    const home = d0.residents.find((r) => r.tenantId === TENANT)!.propertyId;
    const elsewhere = d0.properties.find((p) => p.mealsIncluded && p.id !== home)!.id;
    mustFail(ops.addMessReview(d0, TENANT, elsewhere, { taste: 5, hygiene: 5, quantity: 5, comment: 'x' }), /currently stay/);
    mustFail(ops.addMessReview(d0, TENANT, home, { taste: 0, hygiene: 5, quantity: 5, comment: '' }), /1 to 5/);
    mustFail(ops.addMessReview(d0, OWNER, home, { taste: 5, hygiene: 5, quantity: 5, comment: '' }), /./);
    const a = ok(ops.addMessReview(d0, TENANT, home, { taste: 4, hygiene: 5, quantity: 3, comment: 'Good dal' }));
    const n = a.data.messReviews.filter((r) => r.propertyId === home && r.tenantId === TENANT).length;
    const b = ok(ops.addMessReview(a.data, TENANT, home, { taste: 5, hygiene: 5, quantity: 5, comment: 'Better now' }));
    assert.equal(b.data.messReviews.filter((r) => r.propertyId === home && r.tenantId === TENANT).length, n, 'updates, does not duplicate');
    assert.equal(summarizeReviews(b.data.messReviews.filter((r) => r.tenantId === TENANT)).overall, 5);
  });
});
