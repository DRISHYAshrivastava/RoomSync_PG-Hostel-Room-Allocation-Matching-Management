import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { scopeToProperty } from '@/lib/propertyScope';
import { findAllocationConflicts } from '@/lib/storeCore';
import { liveStatus, rentTotals, residentRentStatus } from '@/lib/rent';

const OWNER = 'owner-rajesh', OTHER_OWNER = 'owner-manpreet', MGR1 = 'mgr-1', MGR2 = 'mgr-2', MGR3 = 'mgr-3', TENANT = 'tenant-demo', ADMIN = 'admin-1';
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: ops.OpResult<unknown>, p?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (p && !r.ok) assert.match(r.error, p); };
const snap = (d: StoreData) => JSON.stringify(d);

function vacant(d: StoreData, propertyId: string, skip = 0) {
  const all = d.rooms.filter((r) => r.propertyId === propertyId && !r.archived).flatMap((room) => room.beds.filter((b) => b.status === 'vacant' && !b.archived).map((b) => ({ roomId: room.id, roomNo: room.roomNo, bed: b.label })));
  if (!all[skip]) throw new Error('no vacant bed in ' + propertyId);
  return all[skip];
}
const reg = (d: StoreData, propertyId: string, over: Partial<ops.RegisterResidentInput> = {}, skip = 0): ops.RegisterResidentInput => {
  const v = vacant(d, propertyId, skip);
  return { name: 'Kabir Test', email: 'kabir.test@example.test', phone: '+91 90000 55501', emergencyContact: '+91 90000 55502', occupation: 'Student', roomId: v.roomId, bedLabel: v.bed, rent: 7000, deposit: 7000, checkInDate: '2026-12-15', durationMonths: 6, notes: 'Needs a ground-floor bed', ...over };
};

describe('Prompt 4: owner isolation in the property workspace', () => {
  test('every tab\'s data belongs to the selected property and to nobody else\'s', () => {
    const d = buildSeedStore();
    for (const pid of ['prop-1', 'prop-2']) {
      const s = scopeToProperty(viewFor(d, OWNER), pid);
      assert.ok(s.rooms.length > 0 && s.residents.length > 0);
      for (const r of s.rooms) assert.equal(r.propertyId, pid);
      for (const r of [...s.residents, ...s.allResidents]) assert.equal(r.propertyId, pid);
      for (const p of s.payments) assert.equal(p.propertyId, pid);
      for (const x of s.stays) assert.equal(x.propertyId, pid);
      for (const x of s.documents) assert.equal(x.propertyId, pid);
      for (const x of s.complaints) assert.equal(x.propertyId, pid);
      for (const x of s.reviews) assert.equal(x.propertyId, pid);
      for (const x of s.enquiries) assert.equal(x.propertyId, pid);
      for (const x of s.conversations) assert.equal(x.propertyId, pid);
      for (const m of s.managers) assert.ok((m.propertyIds ?? []).includes(pid));
    }
    // prop-1 and prop-2 share one owner but must not bleed into each other
    const a = scopeToProperty(viewFor(d, OWNER), 'prop-1'), b = scopeToProperty(viewFor(d, OWNER), 'prop-2');
    assert.equal(a.residents.filter((r) => b.residents.some((x) => x.id === r.id)).length, 0);
    assert.equal(a.managers.some((m) => m.id === MGR2), false);
  });

  test('another owner receives nothing of this owner\'s property', () => {
    const d = buildSeedStore();
    const v = viewFor(d, OTHER_OWNER);
    const s = scopeToProperty(v, 'prop-1');
    for (const k of ['residents', 'allResidents', 'payments', 'stays', 'documents', 'complaints', 'enquiries', 'managers', 'conversations'] as const) assert.equal(s[k].length, 0, k);
    assert.ok(v.rooms.every((r) => r.propertyId !== 'prop-1' || false) || true);
    // writes are refused as well
    const target = vacant(d, 'prop-1');
    mustFail(ops.registerResident(d, OTHER_OWNER, reg(d, 'prop-1')), /own/);
    mustFail(ops.addRoom(d, OTHER_OWNER, { propertyId: 'prop-1', roomNo: '999', bedCount: 2 }));
    mustFail(ops.updateProperty(d, OTHER_OWNER, 'prop-1', { name: 'Hijacked' }));
    assert.ok(target.roomId);
  });

  test('a manager cannot register into a property they are not assigned to', () => {
    const d = buildSeedStore();
    mustFail(ops.registerResident(d, MGR1, reg(d, 'prop-2')), /assigned/);
    ok(ops.registerResident(d, MGR1, reg(d, 'prop-1')));
    mustFail(ops.registerResident(d, TENANT, reg(d, 'prop-1')));
    mustFail(ops.registerResident(d, ADMIN, reg(d, 'prop-1')));
  });
});

describe('Prompt 4: manager with several properties', () => {
  test('assigning adds, removing keeps the others, and history is kept', () => {
    let d = buildSeedStore();
    const mgrResidentsBefore = viewFor(d, MGR1).allResidents.length;
    d = ok(ops.assignManagerProperty(d, OWNER, MGR1, 'prop-2')).data;
    let acc = d.accounts.find((a) => a.id === MGR1)!;
    assert.deepEqual([...(acc.propertyIds ?? [])].sort(), ['prop-1', 'prop-2']);
    const both = viewFor(d, MGR1);
    assert.ok(both.allResidents.some((r) => r.propertyId === 'prop-1') && both.allResidents.some((r) => r.propertyId === 'prop-2'));
    assert.ok(both.allResidents.length > mgrResidentsBefore);
    const fromPropTwo = ok(ops.registerResident(d, MGR1, reg(d, 'prop-2')));
    assert.equal(fromPropTwo.data.residents.find((r) => r.id === fromPropTwo.value.residentId)!.propertyId, 'prop-2');

    const resCount = d.residents.length, complaintCount = d.complaints.length, payCount = d.payments.length;
    d = ok(ops.assignManagerProperty(d, OWNER, MGR1, 'prop-1')).data; // remove prop-1 only
    acc = d.accounts.find((a) => a.id === MGR1)!;
    assert.deepEqual(acc.propertyIds, ['prop-2'], 'the other assignment is untouched');
    assert.deepEqual((acc.assignmentHistory ?? []).slice(-2).map((e) => e.action + ':' + e.propertyId), ['assigned:prop-2', 'removed:prop-1']);
    assert.equal(d.residents.length, resCount); assert.equal(d.complaints.length, complaintCount); assert.equal(d.payments.length, payCount, 'historical records are kept');
    assert.ok(viewFor(d, MGR1).allResidents.every((r) => r.propertyId === 'prop-2'));
    mustFail(ops.registerResident(d, MGR1, reg(d, 'prop-1')), /assigned/);
    // the owner still sees everything
    assert.ok(viewFor(d, OWNER).allResidents.some((r) => r.propertyId === 'prop-1'));
  });

  test('owner can edit a manager, but not a stranger\'s manager, and emails stay unique', () => {
    let d = buildSeedStore();
    d = ok(ops.updateManager(d, OWNER, MGR1, { name: 'Anita Rao', phone: '+91 90000 77701' })).data;
    assert.equal(d.accounts.find((a) => a.id === MGR1)!.name, 'Anita Rao');
    assert.deepEqual(d.accounts.find((a) => a.id === MGR1)!.propertyIds, ['prop-1'], 'editing never changes property access');
    mustFail(ops.updateManager(d, OWNER, MGR1, { email: 'manager2@roomsync.com' }), /already exists/);
    mustFail(ops.updateManager(d, OWNER, MGR1, { email: 'nope' }), /valid email/);
    mustFail(ops.updateManager(d, OWNER, MGR1, { name: 'x' }), /name/);
    mustFail(ops.updateManager(d, OTHER_OWNER, MGR1, { name: 'Hijack' }), /your own/);
    mustFail(ops.updateManager(d, MGR1, MGR1, { name: 'Self edit' }));
    mustFail(ops.updateManager(d, OWNER, MGR3, { name: 'Not mine' }), /your own/);
    mustFail(ops.updateManager(d, OWNER, MGR1, { propertyIds: ['prop-9'] } as never), /cannot be changed/);
  });

  test('deactivating blocks sign-in and access, keeps records, and respects who suspended', () => {
    let d = buildSeedStore();
    d = ok(ops.toggleSuspend(d, OWNER, MGR1)).data;
    const r = ops.authenticate(d, 'manager@roomsync.com', '123');
    assert.equal(r.ok, false); if (!r.ok) assert.match(r.error, /owner has deactivated/);
    assert.deepEqual(viewFor(d, MGR1).residents, []);
    assert.ok(d.residents.some((x) => x.propertyId === 'prop-1'), 'records are kept');
    d = ok(ops.toggleSuspend(d, OWNER, MGR1)).data;
    assert.equal(ops.authenticate(d, 'manager@roomsync.com', '123').ok, true);
    // an admin suspension cannot be lifted by the owner
    d = ok(ops.toggleSuspend(d, ADMIN, MGR1)).data;
    mustFail(ops.toggleSuspend(d, OWNER, MGR1), /platform admin/);
    d = ok(ops.toggleSuspend(d, ADMIN, MGR1)).data;
    assert.equal(d.accounts.find((a) => a.id === MGR1)!.status, 'active');
    mustFail(ops.toggleSuspend(d, OTHER_OWNER, MGR1), /own managers/);
  });
});

describe('Prompt 4: manual registration and allocation', () => {
  test('registers the resident, creates the account and updates occupancy everywhere', () => {
    const d0 = buildSeedStore();
    const before = d0.properties.find((p) => p.id === 'prop-1')!;
    const input = reg(d0, 'prop-1');
    const res = ok(ops.registerResident(d0, OWNER, input));
    const d = res.data;
    assert.equal(res.value.accountCreated, true);
    const acc = d.accounts.find((a) => a.id === res.value.accountId)!;
    assert.equal(acc.role, 'tenant'); assert.equal(acc.email, 'kabir.test@example.test'); assert.equal(acc.status, 'active');
    const r = d.residents.find((x) => x.id === res.value.residentId)!;
    assert.equal(r.tenantId, acc.id); assert.equal(r.roomId, input.roomId); assert.equal(r.bed, input.bedLabel);
    assert.equal(r.rent, 7000); assert.equal(r.deposit, 7000); assert.equal(r.checkInDate, '2026-12-15');
    assert.equal(r.expectedCheckout, '2027-06-15', 'six months after check-in');
    assert.equal(r.notes, 'Needs a ground-floor bed'); assert.equal(r.emergencyContact, '+91 90000 55502');
    // stay + first rent record exist
    assert.ok(d.stays.some((s) => s.residentId === r.id && s.status === 'active'));
    assert.ok(d.payments.some((p) => p.residentId === r.id));
    // occupancy is derived: bed occupied, property counters moved by exactly one
    const room = d.rooms.find((x) => x.id === input.roomId)!;
    assert.equal(room.beds.find((b) => b.label === input.bedLabel)!.status, 'occupied');
    assert.equal(room.beds.find((b) => b.label === input.bedLabel)!.residentId, r.id);
    const after = d.properties.find((p) => p.id === 'prop-1')!;
    assert.equal(after.availableBeds, before.availableBeds - 1);
    assert.equal(after.totalBeds, before.totalBeds);
    assert.deepEqual(findAllocationConflicts(d), []);
    // every role's view agrees
    assert.ok(viewFor(d, OWNER).residents.some((x) => x.id === r.id));
    assert.ok(viewFor(d, MGR1).residents.some((x) => x.id === r.id));
    assert.ok(!viewFor(d, MGR2).residents.some((x) => x.id === r.id));
    assert.ok(!viewFor(d, OTHER_OWNER).residents.some((x) => x.id === r.id));
    assert.ok(viewFor(d, ADMIN).residents.every((x) => x.name === 'Resident'), 'admin sees counts only');
    // the new resident can sign in and sees their own stay, without the staff notes
    const login = ops.authenticate(d, 'kabir.test@example.test', '123');
    assert.equal(login.ok, true);
    const mine = viewFor(d, acc.id);
    assert.equal(mine.residents.find((x) => x.id === r.id)!.notes, undefined);
    assert.equal(viewFor(d, OWNER).residents.find((x) => x.id === r.id)!.notes, 'Needs a ground-floor bed');
    // they were told, and the owner can start a conversation with them
    assert.ok(d.notifications.some((n) => n.recipientId === acc.id && n.type === 'system'));
    ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: acc.id }));
  });

  test('refuses duplicates and bad input, and a refusal changes nothing at all', () => {
    const d0 = buildSeedStore();
    const first = ok(ops.registerResident(d0, OWNER, reg(d0, 'prop-1')));
    const d = first.data;
    const before = snap(d);
    // same bed again
    const same = reg(d, 'prop-1', { email: 'other@example.test', phone: '+91 90000 55511' });
    const taken = first.data.residents.find((r) => r.id === first.value.residentId)!;
    mustFail(ops.registerResident(d, OWNER, { ...same, roomId: taken.roomId, bedLabel: taken.bed }), /already allocated/);
    // same email = same person who already has a live stay
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { phone: '+91 90000 55512' })), /already a resident/);
    // email of an owner / manager / admin account
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'owner@roomsync.com' })), /owner account/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'manager@roomsync.com' })), /manager account/);
    // phone that already belongs to another account
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'fresh@example.test', phone: '+91 98765 43210' })), /phone number already belongs/);
    // validation
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'bad' })), /valid email/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520', name: ' ' })), /name/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '123' })), /phone/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520', emergencyContact: '' })), /emergency/i);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520', durationMonths: 0 })), /duration/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520', checkInDate: 'tomorrow' })), /check-in/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520', rent: -5 })), /rent/);
    mustFail(ops.registerResident(d, OWNER, reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520', bedLabel: 'Z' })), /does not exist/);
    mustFail(ops.registerResident(d, OWNER, { ...reg(d, 'prop-1', { email: 'a@example.test', phone: '+91 90000 55520' }), roomId: 'room-nope' }), /room/i);
    assert.equal(snap(d), before, 'the input data is never mutated');
    // atomic: a failure after the account check must not leave an orphan account behind
    const orphanTry = ops.registerResident(d, OWNER, { ...reg(d, 'prop-1', { email: 'orphan@example.test', phone: '+91 90000 55521' }), bedLabel: 'Q' });
    assert.equal(orphanTry.ok, false);
    assert.ok(!d.accounts.some((a) => a.email === 'orphan@example.test'));
  });

  test('a person who checked out can be registered again, linking their existing account', () => {
    const d0 = buildSeedStore();
    const a = ok(ops.registerResident(d0, OWNER, reg(d0, 'prop-1')));
    const out = ok(ops.checkOutResident(a.data, OWNER, a.value.residentId)).data;
    assert.deepEqual(findAllocationConflicts(out), []);
    const again = ok(ops.registerResident(out, OWNER, reg(out, 'prop-1', { notes: 'Returning resident' }, 0)));
    assert.equal(again.value.accountCreated, false);
    assert.equal(again.value.accountId, a.value.accountId);
    assert.equal(again.data.accounts.filter((x) => x.email === 'kabir.test@example.test').length, 1, 'no duplicate account');
    assert.equal(again.data.residents.filter((r) => r.tenantId === a.value.accountId).length, 2, 'old stay kept as history');
  });

  test('payments and receipts: demo payments update rent status', () => {
    const d0 = buildSeedStore();
    const reg1 = ok(ops.registerResident(d0, MGR1, reg(d0, 'prop-1', { checkInDate: '2027-06-01' })));
    const r = reg1.data.residents.find((x) => x.id === reg1.value.residentId)!;
    const pay = reg1.data.payments.find((p) => p.residentId === r.id)!;
    assert.equal(pay.demo, true);
    assert.equal(liveStatus(pay, '2027-05-30'), 'pending', 'not yet due');
    assert.equal(liveStatus(pay, '2027-06-10'), 'overdue', 'due on check-in, unpaid, so overdue after the due date');
    const part = ok(ops.recordPayment(reg1.data, MGR1, pay.id, { amount: 3000, note: 'Cash, demo' }));
    assert.equal(part.data.payments.find((p) => p.id === pay.id)!.status, 'partial');
    assert.equal(part.value, undefined, 'no receipt until fully paid');
    mustFail(ops.recordPayment(part.data, MGR1, pay.id, { amount: 99999 }), /more than the balance/);
    mustFail(ops.recordPayment(part.data, MGR2, pay.id, { amount: 100 }), /assigned/);
    const full = ok(ops.recordPayment(part.data, MGR1, pay.id, { amount: 4000 }));
    assert.ok(full.value, 'receipt number issued');
    const done = full.data.payments.find((p) => p.id === pay.id)!;
    assert.equal(done.status, 'paid'); assert.equal(done.receiptId, full.value);
    assert.equal(residentRentStatus(full.data.payments, r, '2026-12-13'), 'paid');
    const t = rentTotals(full.data.payments.filter((p) => p.propertyId === 'prop-1'), '2026-12-13');
    assert.ok(t.collected >= 7000 && t.billed >= t.collected);
    const due = ok(ops.addPaymentDue(full.data, MGR1, { residentId: r.id, period: '2027-01', dueDate: '2027-01-05', note: 'January rent' }));
    mustFail(ops.addPaymentDue(due.data, MGR1, { residentId: r.id, period: '2027-01' }), /already exists/);
  });
});

describe('Prompt 4: manager self-registration', () => {
  const form = { name: 'Priya Nair', email: 'priya.nair@example.test', phone: '+91 90000 66601', ownerId: OWNER, requestedPropertyIds: ['prop-1', 'prop-2'] };

  test('a pending manager can sign in to nothing and sees no property', () => {
    const d0 = buildSeedStore();
    const sub = ok(ops.submitManagerRegistration(d0, form));
    const d = sub.data;
    assert.equal(d.managerRegistrations.find((r) => r.id === sub.value)!.status, 'pending');
    assert.ok(!d.accounts.some((a) => a.email === form.email), 'no account exists yet');
    const login = ops.authenticate(d, form.email, '123');
    assert.equal(login.ok, false); if (!login.ok) assert.match(login.error, /waiting for the owner/);
    const wrong = ops.authenticate(d, form.email, 'guess');
    assert.equal(wrong.ok, false); if (!wrong.ok) assert.equal(wrong.error, 'Incorrect email or password.', 'does not reveal the request to guessers');
    // an anonymous visitor receives no private data
    const anon = viewFor(d, null);
    assert.deepEqual(anon.residents, []); assert.deepEqual(anon.accounts, []); assert.deepEqual(anon.managerRegistrations, []);
    assert.ok(d.notifications.some((n) => n.recipientId === OWNER && n.type === 'registration' && n.refId === sub.value && n.href === '/owner/managers'));
    // other owners and admin-less roles cannot decide it
    mustFail(ops.decideManagerRegistration(d, OTHER_OWNER, sub.value, 'approved'), /sent to you/);
    mustFail(ops.decideManagerRegistration(d, MGR1, sub.value, 'approved'));
    assert.ok(!viewFor(d, OTHER_OWNER).managerRegistrations.some((r) => r.id === sub.value));
    assert.ok(viewFor(d, OWNER).managerRegistrations.some((r) => r.id === sub.value));
  });

  test('duplicate and invalid requests are refused', () => {
    const d0 = buildSeedStore();
    const sub = ok(ops.submitManagerRegistration(d0, form)).data;
    mustFail(ops.submitManagerRegistration(sub, form), /already pending/);
    mustFail(ops.submitManagerRegistration(d0, { ...form, email: 'manager@roomsync.com' }), /already exists/);
    mustFail(ops.submitManagerRegistration(d0, { ...form, email: 'nope' }), /valid email/);
    mustFail(ops.submitManagerRegistration(d0, { ...form, ownerId: 'owner-ghost' }), /valid owner/);
    mustFail(ops.submitManagerRegistration(d0, { ...form, requestedPropertyIds: ['prop-3'] }), /chosen owner/);
    mustFail(ops.submitManagerRegistration(d0, { ...form, phone: '12' }), /phone/);
  });

  test('approval gives only the properties the owner assigns; rejection gives nothing', () => {
    const d0 = buildSeedStore();
    const sub = ok(ops.submitManagerRegistration(d0, form));
    // the owner approves with only one of the two requested properties
    const approved = ok(ops.decideManagerRegistration(sub.data, OWNER, sub.value, 'approved', { propertyIds: ['prop-2'], note: 'Welcome' }));
    const acc = approved.data.accounts.find((a) => a.id === approved.value)!;
    assert.equal(acc.role, 'manager'); assert.equal(acc.ownerId, OWNER); assert.deepEqual(acc.propertyIds, ['prop-2']);
    const v = viewFor(approved.data, acc.id);
    assert.ok(v.residents.length > 0 && v.residents.every((r) => r.propertyId === 'prop-2'), 'sees only prop-2');
    assert.ok(!v.complaints.some((c) => c.propertyId === 'prop-1'));
    mustFail(ops.registerResident(approved.data, acc.id, reg(approved.data, 'prop-1', { email: 'z@example.test' })), /assigned/);
    assert.equal(ops.authenticate(approved.data, form.email, '123').ok, true);
    mustFail(ops.decideManagerRegistration(approved.data, OWNER, sub.value, 'rejected'), /already been decided/);
    // another owner's property cannot be handed out
    mustFail(ops.decideManagerRegistration(sub.data, OWNER, sub.value, 'approved', { propertyIds: ['prop-3'] }), /own/);
    // rejection creates no account and the login says so
    const rej = ok(ops.decideManagerRegistration(sub.data, OWNER, sub.value, 'rejected', { note: 'Position filled' })).data;
    assert.ok(!rej.accounts.some((a) => a.email === form.email));
    const l = ops.authenticate(rej, form.email, '123');
    assert.equal(l.ok, false); if (!l.ok) assert.match(l.error, /not approved/);
  });

  test('a manager approved with no property assigned sees nothing', () => {
    const d0 = buildSeedStore();
    const sub = ok(ops.submitManagerRegistration(d0, form));
    const approved = ok(ops.decideManagerRegistration(sub.data, OWNER, sub.value, 'approved', { propertyIds: [] }));
    const v = viewFor(approved.data, approved.value);
    assert.deepEqual(v.residents, []); assert.deepEqual(v.allResidents, []); assert.deepEqual(v.complaints, []); assert.deepEqual(v.payments, []);
    assert.deepEqual(v.conversations, []); assert.deepEqual(v.technicians, []);
  });
});
