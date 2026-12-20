import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData, Resident } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { migrateStore } from '@/lib/migrate';
import { newId, newComplaintId } from '@/lib/ids';
import { findAllocationConflicts } from '@/lib/storeCore';

const OWNER = 'owner-rajesh';      // owns prop-1, prop-2 ...
const OTHER_OWNER = 'owner-manpreet'; // owns prop-3 ...
const MGR1 = 'mgr-1';              // assigned prop-1 only
const TENANT = 'tenant-demo';      // lives in prop-1
const ADMIN = 'admin-1';

const fresh = () => buildSeedStore();
const snap = (d: StoreData) => JSON.stringify(d);

function vacantBed(d: StoreData, propertyId: string) {
  for (const room of d.rooms.filter((r) => r.propertyId === propertyId && !r.archived)) {
    for (const bed of room.beds) if (bed.status === 'vacant' && !bed.archived) return { roomId: room.id, label: bed.label, roomNo: room.roomNo };
  }
  throw new Error('no vacant bed in ' + propertyId);
}
function occupiedBed(d: StoreData, propertyId: string): Resident {
  const r = d.residents.find((x) => x.propertyId === propertyId && x.status === 'active' && !x.tenantId);
  if (!r) throw new Error('no resident in ' + propertyId);
  return r;
}
const person = (name: string, extra: object = {}) => ({ name, phone: '+91 90000 99999', email: `${name.toLowerCase().replace(/\s/g, '.')}@example.test`, ...extra });
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: ops.OpResult<unknown>, pattern?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (pattern && !r.ok) assert.match(r.error, pattern); };

describe('seed data', () => {
  test('is internally consistent', () => {
    const d = fresh();
    assert.deepEqual(findAllocationConflicts(d), []);
    const ids = (l: { id: string }[]) => l.map((x) => x.id);
    for (const [name, list] of Object.entries({ accounts: d.accounts, properties: d.properties, residents: d.residents, stays: d.stays, payments: d.payments, documents: d.documents, conversations: d.conversations, messages: d.messages, notifications: d.notifications, technicians: d.technicians })) {
      assert.equal(new Set(ids(list)).size, list.length, `duplicate ids in ${name}`);
    }
    const res = new Set(ids(d.residents)), acc = new Set(ids(d.accounts)), prop = new Set(ids(d.properties));
    for (const s of d.stays) assert.ok(res.has(s.residentId) && prop.has(s.propertyId));
    for (const p of d.payments) assert.ok(res.has(p.residentId) && p.demo === true);
    for (const c of d.conversations) for (const a of c.participantIds) assert.ok(acc.has(a));
    for (const n of d.notifications) assert.ok(acc.has(n.recipientId));
    for (const k of ['technicians', 'checkoutRequests', 'roommateChangeRequests', 'listingReports', 'moderationActions', 'searchHistory', 'managerRegistrations', 'documents', 'notifications'] as const) assert.ok(d[k].length > 0, `${k} should be seeded`);
  });
  test('occupancy is derived from allocations', () => {
    const d = fresh();
    for (const p of d.properties) {
      const beds = d.rooms.filter((r) => r.propertyId === p.id).flatMap((r) => r.beds);
      if (!beds.length) continue;
      assert.equal(p.totalBeds, beds.length);
      assert.equal(p.availableBeds, beds.filter((b) => b.status === 'vacant').length);
    }
    assert.ok(d.documents.every((x) => !x.maskedId || ops.isMaskedId(x.maskedId)));
  });
});

describe('duplicate allocation', () => {
  test('a bed that is already allocated is refused and nothing changes', () => {
    const d = fresh();
    const taken = occupiedBed(d, 'prop-1');
    const before = snap(d);
    mustFail(ops.allocateResident(d, MGR1, { roomId: taken.roomId, bedLabel: taken.bed, person: person('New Person') }), /already allocated/);
    assert.equal(snap(d), before);
  });
  test('allocating twice into the same bed: second attempt fails', () => {
    const d = fresh();
    const bed = vacantBed(d, 'prop-1');
    const a = ok(ops.allocateResident(d, MGR1, { roomId: bed.roomId, bedLabel: bed.label, person: person('First Person') }));
    mustFail(ops.allocateResident(a.data, MGR1, { roomId: bed.roomId, bedLabel: bed.label, person: person('Second Person') }), /already allocated to First Person/);
    assert.deepEqual(findAllocationConflicts(a.data), []);
  });
  test('the same person cannot hold two beds in one property', () => {
    const d = fresh();
    const b1 = vacantBed(d, 'prop-1');
    const a = ok(ops.allocateResident(d, OWNER, { roomId: b1.roomId, bedLabel: b1.label, person: person('Same Person') }));
    const b2 = vacantBed(a.data, 'prop-1');
    mustFail(ops.allocateResident(a.data, OWNER, { roomId: b2.roomId, bedLabel: b2.label, person: person('Same Person') }), /already stays at/);
  });
  test('a successful allocation updates occupancy, stay and rent record, and counters stay derived', () => {
    const d = fresh();
    const p0 = d.properties.find((p) => p.id === 'prop-1')!;
    const bed = vacantBed(d, 'prop-1');
    const a = ok(ops.allocateResident(d, MGR1, { roomId: bed.roomId, bedLabel: bed.label, person: person('Fresh Resident') }));
    const p1 = a.data.properties.find((p) => p.id === 'prop-1')!;
    assert.equal(p1.availableBeds, p0.availableBeds - 1);
    assert.equal(p1.totalBeds, p0.totalBeds);
    assert.ok(a.data.stays.some((s) => s.residentId === a.value && s.status === 'active'));
    assert.ok(a.data.payments.some((x) => x.residentId === a.value && x.demo === true));
    assert.equal(a.data.rooms.find((r) => r.id === bed.roomId)!.beds.find((b) => b.label === bed.label)!.status, 'occupied');
  });
});

describe('wrong-owner access', () => {
  test('another owner cannot change, remove or allocate into this owner\'s property', () => {
    const d = fresh();
    const before = snap(d);
    const bed = vacantBed(d, 'prop-1');
    const r = occupiedBed(d, 'prop-1');
    mustFail(ops.updateProperty(d, OTHER_OWNER, 'prop-1', { monthlyRent: 1 }), /only manage properties you own/);
    mustFail(ops.removeProperty(d, OTHER_OWNER, 'prop-1'), /only manage properties you own/);
    mustFail(ops.allocateResident(d, OTHER_OWNER, { roomId: bed.roomId, bedLabel: bed.label, person: person('Intruder') }), /only manage properties you own/);
    mustFail(ops.updateResident(d, OTHER_OWNER, r.id, { rent: 1 }), /own/);
    mustFail(ops.checkOutResident(d, OTHER_OWNER, r.id), /own/);
    mustFail(ops.addRoom(d, OTHER_OWNER, { propertyId: 'prop-1', roomNo: '999', bedCount: 2 }), /own/);
    mustFail(ops.setBedStatus(d, OTHER_OWNER, bed.roomId, bed.label, 'notice'), /own/);
    assert.equal(snap(d), before, 'input store must not be modified');
  });
  test('an owner cannot assign a manager to a property they do not own, or add a manager for someone else', () => {
    const d = fresh();
    mustFail(ops.assignManagerProperty(d, OWNER, MGR1, 'prop-3'), /own/);
    mustFail(ops.addManager(d, OWNER, OTHER_OWNER, { name: 'X Manager', email: 'x@example.test', phone: '+91 90000 12345', propertyId: 'prop-3' }), /your own account/);
    mustFail(ops.addManager(d, OWNER, OWNER, { name: 'X Manager', email: 'x@example.test', phone: '+91 90000 12345', propertyId: 'prop-3' }), /own/);
  });
  test('an owner cannot list a property under another owner\'s id', () => {
    const d = fresh();
    const p = d.properties.find((x) => x.id === 'prop-1')!;
    const { id: _id, ...input } = p; void _id;
    mustFail(ops.addProperty(d, OTHER_OWNER, { ...input, ownerId: OWNER }), /your own account/);
  });
  test('owners cannot edit protected listing fields', () => {
    const d = fresh();
    mustFail(ops.updateProperty(d, OWNER, 'prop-1', { ownerId: OTHER_OWNER }), /cannot change/);
    mustFail(ops.updateProperty(d, OWNER, 'prop-1', { verified: false }), /cannot change/);
    mustFail(ops.updateProperty(d, OWNER, 'prop-1', { listingStatus: 'active' }), /cannot change/);
    const a = ok(ops.updateProperty(d, OWNER, 'prop-1', { availableBeds: 999, name: 'Renamed PG' }));
    const p = a.data.properties.find((x) => x.id === 'prop-1')!;
    assert.equal(p.name, 'Renamed PG');
    assert.notEqual(p.availableBeds, 999, 'availableBeds is derived and cannot be set by hand');
  });
  test('read side: an owner only receives their own records', () => {
    const d = fresh();
    const v = viewFor(d, OTHER_OWNER);
    assert.ok(v.residents.every((r) => d.properties.find((p) => p.id === r.propertyId)!.ownerId === OTHER_OWNER));
    assert.ok(v.complaints.every((c) => d.properties.find((p) => p.id === c.propertyId)!.ownerId === OTHER_OWNER));
    assert.ok(v.payments.every((p) => d.properties.find((x) => x.id === p.propertyId)!.ownerId === OTHER_OWNER));
    assert.ok(v.accounts.every((a) => a.id === OTHER_OWNER || a.ownerId === OTHER_OWNER));
  });
});

describe('wrong-manager access', () => {
  test('a manager cannot touch a property they are not assigned to', () => {
    const d = fresh();
    assert.deepEqual(d.accounts.find((a) => a.id === MGR1)!.propertyIds, ['prop-1']);
    const before = snap(d);
    const bed2 = vacantBed(d, 'prop-2');
    const r2 = occupiedBed(d, 'prop-2');
    const enq2 = d.enquiries.find((e) => e.propertyId === 'prop-2');
    mustFail(ops.allocateResident(d, MGR1, { roomId: bed2.roomId, bedLabel: bed2.label, person: person('Wrong Place') }), /assigned/);
    mustFail(ops.updateResident(d, MGR1, r2.id, { paid: 0 }), /assigned/);
    mustFail(ops.checkOutResident(d, MGR1, r2.id), /assigned/);
    mustFail(ops.setBedStatus(d, MGR1, r2.roomId, r2.bed, 'notice'), /assigned/);
    mustFail(ops.addRoom(d, MGR1, { propertyId: 'prop-2', roomNo: '888', bedCount: 1 }), /assigned/);
    if (enq2) mustFail(ops.updateEnquiryStatus(d, MGR1, enq2.id, 'accepted'), /assigned/);
    const c2 = d.complaints.find((c) => c.propertyId === 'prop-2')!;
    mustFail(ops.updateComplaint(d, MGR1, c2.id, { status: 'in-progress' }, 'try'), /assigned/);
    mustFail(ops.addTechnician(d, MGR1, { name: 'Tech Nope', skill: 'Plumber', phone: '+91 90000 55555', propertyIds: ['prop-2'] }), /assigned/);
    assert.equal(snap(d), before);
  });
  test('a manager can operate the property they are assigned to', () => {
    const d = fresh();
    const r = occupiedBed(d, 'prop-1');
    ok(ops.updateResident(d, MGR1, r.id, { paid: 0 }));
    const bed = vacantBed(d, 'prop-1');
    ok(ops.allocateResident(d, MGR1, { roomId: bed.roomId, bedLabel: bed.label, person: person('Right Place') }));
  });
  test('multiple assignments: adding one never replaces the others', () => {
    const d = fresh();
    const a = ok(ops.assignManagerProperty(d, OWNER, MGR1, 'prop-5'));
    const ids = a.data.accounts.find((x) => x.id === MGR1)!.propertyIds!;
    assert.deepEqual([...ids].sort(), ['prop-1', 'prop-5']);
    const bed4 = vacantBed(a.data, 'prop-5');
    ok(ops.allocateResident(a.data, MGR1, { roomId: bed4.roomId, bedLabel: bed4.label, person: person('Second Property') }));
    const bed1 = vacantBed(a.data, 'prop-1');
    ok(ops.allocateResident(a.data, MGR1, { roomId: bed1.roomId, bedLabel: bed1.label, person: person('First Property') }));
    // removal also leaves the other assignment alone and keeps history
    const b = ok(ops.assignManagerProperty(a.data, OWNER, MGR1, 'prop-5'));
    const m = b.data.accounts.find((x) => x.id === MGR1)!;
    assert.deepEqual(m.propertyIds, ['prop-1']);
    assert.deepEqual(m.assignmentHistory!.map((e) => e.action), ['assigned', 'removed']);
    mustFail(ops.allocateResident(b.data, MGR1, { roomId: bed4.roomId, bedLabel: 'B', person: person('After Removal') }));
  });
  test('a manager cannot be assigned a property of a different owner', () => {
    const d = fresh();
    mustFail(ops.assignManagerProperty(d, OTHER_OWNER, MGR1, 'prop-3'), /your own managers/);
  });
  test('read side: a manager only receives the assigned property', () => {
    const v = viewFor(fresh(), MGR1);
    assert.ok(v.residents.length > 0 && v.residents.every((r) => r.propertyId === 'prop-1'));
    assert.ok(v.complaints.every((c) => c.propertyId === 'prop-1'));
    assert.ok(v.payments.every((p) => p.propertyId === 'prop-1'));
    assert.ok(v.technicians.every((t) => t.propertyIds.includes('prop-1')));
  });
  test('pending and unapproved managers get no access', () => {
    const d = fresh();
    const reg = ok(ops.submitManagerRegistration(d, { name: 'Pending Person', email: 'pending@example.test', phone: '+91 90000 77777', ownerId: OWNER, requestedPropertyIds: ['prop-1'] }));
    assert.equal(reg.data.accounts.some((a) => a.email === 'pending@example.test'), false);
    assert.equal(ops.authenticate(reg.data, 'pending@example.test', '123').ok, false);
    const approved = ok(ops.decideManagerRegistration(reg.data, OWNER, reg.value, 'approved', { propertyIds: ['prop-1'] }));
    assert.equal(ops.authenticate(approved.data, 'pending@example.test', '123').ok, true);
    mustFail(ops.decideManagerRegistration(reg.data, OTHER_OWNER, reg.value, 'approved'), /sent to you/);
  });
});

describe('resident and admin permissions', () => {
  test('a resident can only change their own record and only in limited ways', () => {
    const d = fresh();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const other = occupiedBed(d, 'prop-1');
    ok(ops.updateResident(d, TENANT, me.id, { proof: 'uploaded' }));
    mustFail(ops.updateResident(d, TENANT, other.id, { proof: 'uploaded' }), /your own/);
    mustFail(ops.updateResident(d, TENANT, me.id, { rent: 1 }), /cannot change/);
    mustFail(ops.updateResident(d, TENANT, me.id, { paid: me.rent }), /cannot change/);
    mustFail(ops.updateResident(d, TENANT, me.id, { proof: 'verified' }), /upload/);
  });
  test('admin cannot run property operations and sees residents only as redacted counts', () => {
    const d = fresh();
    const r = occupiedBed(d, 'prop-1');
    const bed = vacantBed(d, 'prop-1');
    mustFail(ops.updateResident(d, ADMIN, r.id, { rent: 1 }));
    mustFail(ops.allocateResident(d, ADMIN, { roomId: bed.roomId, bedLabel: bed.label, person: person('Admin Pick') }));
    mustFail(ops.updateProperty(d, ADMIN, 'prop-1', { monthlyRent: 1 }), /approve or unverify/);
    const v = viewFor(d, ADMIN);
    assert.ok(v.residents.length > 100);
    assert.ok(v.residents.every((x) => x.name === 'Resident' && x.phone === '' && x.rent === 0));
    assert.equal(v.documents.length, 0);
    assert.equal(v.conversations.length, 0);
    assert.equal(v.payments.length, 0);
  });
  test('accounts exposed to pages never include passwords', () => {
    for (const id of [ADMIN, OWNER, MGR1, TENANT]) assert.ok(viewFor(fresh(), id).accounts.every((a) => !('password' in a)));
  });
  test('no actor means no access', () => {
    const d = fresh();
    mustFail(ops.updateProperty(d, null, 'prop-1', { monthlyRent: 1 }), /sign in/i);
    mustFail(ops.addComplaint(d, null, { propertyId: 'prop-1', propertyName: '', tenantId: TENANT, residentName: '', category: 'x', title: 'x', description: 'x', photos: [], priority: 'low' }), /sign in/i);
    assert.equal(viewFor(d, null).residents.length, 0);
  });
});

describe('non-destructive deletion', () => {
  test('checking out archives the resident and keeps payments, stay and bed history', () => {
    const d = fresh();
    const r = occupiedBed(d, 'prop-1');
    const payments = d.payments.filter((p) => p.residentId === r.id).length;
    const a = ok(ops.checkOutResident(d, MGR1, r.id, { actualDate: '2026-12-20' }));
    const after = a.data.residents.find((x) => x.id === r.id)!;
    assert.equal(after.status, 'checked-out');
    assert.equal(a.data.residents.length, d.residents.length, 'resident record is kept');
    assert.equal(a.data.payments.filter((p) => p.residentId === r.id).length, payments);
    const stay = a.data.stays.find((s) => s.residentId === r.id)!;
    assert.equal(stay.status, 'checked-out'); assert.equal(stay.actualCheckout, '2026-12-20');
    const bed = a.data.rooms.find((x) => x.id === r.roomId)!.beds.find((b) => b.label === r.bed)!;
    assert.equal(bed.status, 'vacant');
    assert.equal(a.data.properties.find((p) => p.id === 'prop-1')!.availableBeds, d.properties.find((p) => p.id === 'prop-1')!.availableBeds + 1);
    mustFail(ops.checkOutResident(a.data, MGR1, r.id), /already/);
  });
  test('occupied rooms, beds and properties cannot be removed', () => {
    const d = fresh();
    const r = occupiedBed(d, 'prop-1');
    mustFail(ops.archiveRoom(d, OWNER, r.roomId), /occupied/);
    mustFail(ops.archiveBed(d, OWNER, r.roomId, r.bed), /occupied/);
    mustFail(ops.removeProperty(d, OWNER, 'prop-1'), /still occupied/);
    mustFail(ops.setBedStatus(d, OWNER, r.roomId, r.bed, 'vacant'), /Check the resident out/);
    const bed = vacantBed(d, 'prop-1');
    ok(ops.archiveBed(d, OWNER, bed.roomId, bed.label));
  });
  test('a property can be archived once empty, and its history survives', () => {
    let d = fresh();
    for (const r of d.residents.filter((x) => x.propertyId === 'prop-1' && x.status !== 'checked-out')) d = ok(ops.checkOutResident(d, OWNER, r.id)).data;
    const a = ok(ops.removeProperty(d, OWNER, 'prop-1'));
    const p = a.data.properties.find((x) => x.id === 'prop-1')!;
    assert.equal(p.listingStatus, 'removed'); assert.ok(p.archivedAt);
    assert.equal(a.data.residents.length, d.residents.length);
    assert.equal(a.data.payments.length, d.payments.length);
    assert.equal(a.data.complaints.length, d.complaints.length);
    assert.ok(viewFor(a.data, 'tenant-demo').properties.every((x) => x.id !== 'prop-1'), 'hidden from public discovery');
  });
  test('removing an account archives it: it cannot log in but its records stay', () => {
    const d = fresh();
    const a = ok(ops.removeAccount(d, ADMIN, OWNER));
    assert.equal(a.data.accounts.length, d.accounts.length);
    assert.equal(a.data.accounts.find((x) => x.id === OWNER)!.status, 'archived');
    assert.equal(a.data.accounts.find((x) => x.id === MGR1)!.status, 'archived');
    assert.equal(ops.authenticate(a.data, 'owner@roomsync.com', '123').ok, false);
    assert.equal(a.data.properties.length, d.properties.length);
    assert.ok(a.data.properties.filter((p) => p.ownerId === OWNER).every((p) => p.listingStatus === 'suspended'));
    assert.equal(a.data.residents.length, d.residents.length);
    mustFail(ops.removeAccount(d, ADMIN, ADMIN), /own account/);
    mustFail(ops.removeAccount(d, OWNER, OTHER_OWNER), /own managers/);
  });
  test('withdrawn enquiries and replaced reviews are archived, not deleted', () => {
    const d = fresh();
    const e = d.enquiries.find((x) => x.tenantId === TENANT)!;
    const a = ok(ops.cancelEnquiry(d, TENANT, e.id));
    assert.equal(a.data.enquiries.find((x) => x.id === e.id)!.archived, true);
    assert.equal(a.data.enquiries.length, d.enquiries.length);
    const r1 = ok(ops.addReview(d, TENANT, { propertyId: 'prop-1', tenantId: TENANT, tenantName: 'x', rating: 5, cleanliness: 5, food: 5, safety: 5, text: 'Great place', photos: [] }));
    const r2 = ok(ops.addReview(r1.data, TENANT, { propertyId: 'prop-1', tenantId: TENANT, tenantName: 'x', rating: 4, cleanliness: 4, food: 4, safety: 4, text: 'Still good', photos: [] }));
    assert.equal(r2.data.reviews.filter((r) => r.tenantId === TENANT && !r.archived).length, 1);
    assert.equal(r2.data.reviews.filter((r) => r.tenantId === TENANT).length, 2);
  });
  test('approved checkout request closes the stay and keeps history', () => {
    const d = fresh();
    const q = d.checkoutRequests.find((x) => x.status === 'pending')!;
    mustFail(ops.decideCheckout(d, OTHER_OWNER, q.id, 'approved'));
    mustFail(ops.decideCheckout(d, OWNER, q.id, 'rejected'), /reason/);
    const a = ok(ops.decideCheckout(d, OWNER, q.id, 'approved'));
    assert.equal(a.data.residents.find((r) => r.id === q.residentId)!.status, 'checked-out');
    assert.equal(a.data.checkoutRequests.find((x) => x.id === q.id)!.status, 'approved');
    mustFail(ops.decideCheckout(a.data, OWNER, q.id, 'approved'), /already been decided/);
  });
});

describe('ids', () => {
  test('are unique and never derived from time or list length', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) seen.add(newId('x'));
    assert.equal(seen.size, 2000);
    assert.match(newComplaintId(), /^C-[A-Z0-9]{8}$/);
    assert.notEqual(newId('prop', ['prop-1']), 'prop-1');
  });
  test('new records get unique ids (no length or timestamp numbering)', () => {
    let d = fresh();
    const complaintIds: string[] = [];
    for (let i = 0; i < 3; i++) {
      const a = ok(ops.addComplaint(d, TENANT, { propertyId: 'prop-1', propertyName: '', tenantId: TENANT, residentName: '', category: 'Electrical', title: `Issue ${i}`, description: 'Something is wrong here', photos: [], priority: 'low' }));
      d = a.data; complaintIds.push(a.value);
    }
    assert.equal(new Set([...complaintIds, ...d.complaints.map((c) => c.id)]).size, d.complaints.length);
    assert.ok(complaintIds.every((id) => /^C-[A-Z0-9]{8}$/.test(id)));
    const m = ok(ops.addManager(d, OWNER, OWNER, { name: 'New Manager', email: 'new.manager@example.test', phone: '+91 90000 44444', propertyId: 'prop-1' }));
    assert.match(m.value, /^mgr-[a-z0-9]{10}$/);
    const s = fresh();
    const bed = vacantBed(s, 'prop-1');
    const r = ok(ops.allocateResident(s, OWNER, { roomId: bed.roomId, bedLabel: bed.label, person: person('Id Check') }));
    assert.match(r.value, /^res-[a-z0-9]{10}$/);
  });
});

describe('complaints, reviews and messaging permissions', () => {
  test('only a current resident of the property can raise a complaint, and only the owner can see it as theirs', () => {
    const d = fresh();
    mustFail(ops.addComplaint(d, OWNER, { propertyId: 'prop-1', propertyName: '', tenantId: OWNER, residentName: '', category: 'x', title: 'x', description: 'x', photos: [], priority: 'low' }));
    const c = d.complaints.find((x) => x.tenantId === TENANT)!;
    mustFail(ops.updateComplaint(d, TENANT, c.id, { priority: 'high' }), /confirm or reopen/);
    mustFail(ops.updateComplaint(d, OTHER_OWNER, c.id, { status: 'resolved' }), /own/);
    ok(ops.updateComplaint(d, OWNER, c.id, { status: 'in-progress' }, 'Technician on the way'));
    assert.ok(viewFor(d, OTHER_OWNER).complaints.every((x) => x.id !== c.id));
  });
  test('anonymous reviews never reveal the author to the owner or manager', () => {
    const d = fresh();
    const a = ok(ops.addReview(d, TENANT, { propertyId: 'prop-1', tenantId: TENANT, tenantName: 'Demo Tenant', rating: 5, cleanliness: 5, food: 5, safety: 5, text: 'Anonymous feedback here', photos: [], anonymous: true }));
    for (const who of [OWNER, MGR1]) {
      const r = viewFor(a.data, who).reviews.find((x) => x.id === a.value)!;
      assert.equal(r.tenantId, 'anonymous'); assert.equal(r.tenantName, 'Anonymous resident');
    }
    assert.equal(viewFor(a.data, TENANT).reviews.find((x) => x.id === a.value)!.tenantId, TENANT);
    const named = ok(ops.addReview(d, TENANT, { propertyId: 'prop-1', tenantId: TENANT, tenantName: 'x', rating: 4, cleanliness: 4, food: 4, safety: 4, text: 'Named feedback here', photos: [], anonymous: false }));
    assert.equal(viewFor(named.data, OWNER).reviews.find((x) => x.id === named.value)!.tenantName, 'Demo Tenant');
  });
  test('conversations are limited to their participants and to valid pairs', () => {
    const d = fresh();
    const conv = d.conversations.find((c) => c.kind === 'manager-resident')!;
    assert.ok(viewFor(d, TENANT).conversations.some((c) => c.id === conv.id));
    assert.ok(viewFor(d, MGR1).conversations.some((c) => c.id === conv.id));
    assert.ok(!viewFor(d, OWNER).conversations.some((c) => c.id === conv.id));
    assert.ok(!viewFor(d, 'mgr-2').conversations.some((c) => c.id === conv.id));
    mustFail(ops.sendMessage(d, 'mgr-2', conv.id, { body: 'hi' }), /not part/);
    mustFail(ops.sendMessage(d, OWNER, conv.id, { body: 'hi' }), /not part/);
    const sent = ok(ops.sendMessage(d, TENANT, conv.id, { body: 'Thanks, see you tomorrow' }));
    assert.ok(viewFor(sent.data, MGR1).messages.some((m) => m.id === sent.value));
    assert.ok(sent.data.notifications.some((n) => n.recipientId === MGR1 && n.type === 'message' && n.refId === conv.id));
    const read = ok(ops.markConversationRead(sent.data, MGR1, conv.id));
    assert.ok(read.value >= 1);
    mustFail(ops.startConversation(d, 'mgr-2', { propertyId: 'prop-1', otherAccountId: TENANT }), /cannot start/);
    mustFail(ops.startConversation(d, TENANT, { propertyId: 'prop-1', otherAccountId: 'mgr-2' }), /cannot start/);
    mustFail(ops.startConversation(d, TENANT, { propertyId: 'prop-1', otherAccountId: ADMIN }), /cannot start/);
    ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT }));
  });
  test('a manager who loses access can no longer read or write the conversation', () => {
    const d = fresh();
    const conv = d.conversations.find((c) => c.kind === 'manager-resident')!;
    const removed = ok(ops.assignManagerProperty(d, OWNER, MGR1, 'prop-1')).data;
    assert.ok(!viewFor(removed, MGR1).conversations.some((c) => c.id === conv.id));
    mustFail(ops.sendMessage(removed, MGR1, conv.id, { body: 'still here?' }), /no longer have access/);
  });
  test('documents: masked ids only, type and size checks, and role-based visibility', () => {
    const d = fresh();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const base = { category: 'id-proof' as const, title: 'My ID', fileName: 'id.pdf', mimeType: 'application/pdf', sizeBytes: 1000, residentId: me.id };
    mustFail(ops.addDocumentRecord(d, TENANT, { ...base, maskedId: '123456789012' }), /masked/);
    mustFail(ops.addDocumentRecord(d, TENANT, { ...base, mimeType: 'application/x-msdownload' }), /PDF, JPG and PNG/);
    mustFail(ops.addDocumentRecord(d, TENANT, { ...base, sizeBytes: 6 * 1024 * 1024 }), /5 MB/);
    mustFail(ops.addDocumentRecord(d, TENANT, { ...base, category: 'agreement' }), /owner or manager/);
    const other = occupiedBed(d, 'prop-1');
    mustFail(ops.addDocumentRecord(d, TENANT, { ...base, residentId: other.id }), /your own/);
    const a = ok(ops.addDocumentRecord(d, TENANT, { ...base, maskedId: 'XXXX XXXX 4821' }));
    assert.ok(viewFor(a.data, TENANT).documents.some((x) => x.id === a.value));
    assert.ok(viewFor(a.data, MGR1).documents.some((x) => x.id === a.value));
    assert.ok(!viewFor(a.data, 'mgr-2').documents.some((x) => x.id === a.value));
    assert.ok(!viewFor(a.data, OTHER_OWNER).documents.some((x) => x.id === a.value));
    assert.ok(!viewFor(a.data, ADMIN).documents.some((x) => x.id === a.value));
    mustFail(ops.verifyDocument(a.data, TENANT, a.value, 'verified'));
    mustFail(ops.verifyDocument(a.data, MGR1, a.value, 'rejected'), /note/);
    ok(ops.verifyDocument(a.data, MGR1, a.value, 'verified'));
  });
  test('listing reports hide the reporter from owners; moderation keeps an audit trail', () => {
    const d = fresh();
    const rep = d.listingReports.find((r) => r.status === 'pending')!;
    const owner = d.properties.find((p) => p.id === rep.propertyId)!.ownerId;
    assert.equal(viewFor(d, owner).listingReports.find((r) => r.id === rep.id)!.reporterId, 'hidden');
    assert.equal(viewFor(d, ADMIN).listingReports.find((r) => r.id === rep.id)!.reporterId, TENANT);
    mustFail(ops.moderateListing(d, owner, { propertyId: rep.propertyId, reportId: rep.id, action: 'suspend', reason: 'Not allowed' }));
    mustFail(ops.moderateListing(d, ADMIN, { propertyId: rep.propertyId, reportId: rep.id, action: 'suspend', reason: '' }), /reason/);
    const s = ok(ops.moderateListing(d, ADMIN, { propertyId: rep.propertyId, reportId: rep.id, action: 'suspend', reason: 'Photos are misleading' }));
    assert.equal(s.data.properties.find((p) => p.id === rep.propertyId)!.listingStatus, 'suspended');
    assert.ok(!viewFor(s.data, TENANT).properties.some((p) => p.id === rep.propertyId), 'hidden from tenants');
    assert.ok(viewFor(s.data, owner).properties.some((p) => p.id === rep.propertyId), 'still visible to its owner');
    const r = ok(ops.moderateListing(s.data, ADMIN, { propertyId: rep.propertyId, action: 'restore', reason: 'Photos corrected' }));
    assert.equal(r.data.properties.find((p) => p.id === rep.propertyId)!.listingStatus, 'active');
    assert.equal(r.data.moderationActions.filter((m) => m.propertyId === rep.propertyId).length, d.moderationActions.filter((m) => m.propertyId === rep.propertyId).length + 2);
    mustFail(ops.submitListingReport(s.data, OWNER, { propertyId: 'prop-1', category: 'Spam', description: 'This is a long enough text' }));
  });
});

describe('versioned, non-destructive migration', () => {
  test('keeps old saved data and adds the new collections', () => {
    const d = fresh();
    const renamed = d.residents.map((r, i) => (i === 0 ? { ...r, name: 'Renamed By User' } : r));
    const extraAccount = { id: 'owner-custom', email: 'custom@example.test', password: 'x', name: 'Custom Owner', role: 'owner' as const, phone: '+91 90000 00000', status: 'active' as const };
    const legacyResidents = renamed.map((r) => { const { status: _s, checkInDate: _c, expectedCheckout: _e, deposit: _d, ...old } = r; void _s; void _c; void _e; void _d; return old; });
    const v3 = { accounts: [...d.accounts, extraAccount], complaints: d.complaints, reviews: d.reviews, rooms: d.rooms, residents: legacyResidents, sessionId: 'owner-custom', activePropertyId: 'all' };
    const props = d.properties.map((p) => (p.id === 'prop-1' ? { ...p, name: 'Edited Name PG' } : p));
    const m = migrateStore(null, { v3, properties: props, enquiries: d.enquiries.slice(0, 1) });
    assert.equal(m.schemaVersion, 6);
    assert.ok(m.accounts.some((a) => a.id === 'owner-custom'));
    assert.equal(m.residents[0].name, 'Renamed By User');
    assert.equal(m.properties.find((p) => p.id === 'prop-1')!.name, 'Edited Name PG');
    assert.equal(m.enquiries.length, 1, 'saved enquiries are kept, not replaced by defaults');
    assert.equal(m.residents.length, d.residents.length);
    assert.ok(m.residents.every((r) => r.status && r.checkInDate && r.deposit !== undefined), 'new resident fields are filled in');
    assert.ok(m.residents.every((r) => m.stays.some((s) => s.residentId === r.id)), 'every resident has a stay');
    assert.ok(m.residents.filter((r) => r.status !== 'checked-out').every((r) => m.payments.some((p) => p.residentId === r.id)), 'every live resident has a rent record');
    for (const k of ['technicians', 'conversations', 'notifications', 'listingReports', 'managerRegistrations'] as const) assert.ok(m[k].length > 0, `${k} seeded for migrated data`);
    assert.deepEqual(findAllocationConflicts(m), []);
  });
  test('is idempotent and keeps what the current version already saved', () => {
    const d = fresh();
    const bed = vacantBed(d, 'prop-1');
    const a = ok(ops.allocateResident(d, MGR1, { roomId: bed.roomId, bedLabel: bed.label, person: person('Saved Person') })).data;
    const once = migrateStore(JSON.parse(JSON.stringify(a)));
    const twice = migrateStore(JSON.parse(JSON.stringify(once)));
    assert.equal(snap(once), snap(twice));
    assert.ok(once.residents.some((r) => r.name === 'Saved Person'));
    assert.equal(once.messages.length, a.messages.length);
  });
  test('fills only the collection that is missing and never overwrites saved ones', () => {
    const d = fresh();
    const partial = JSON.parse(JSON.stringify({ ...d, technicians: undefined, notifications: [] })) as Record<string, unknown>;
    delete partial.technicians;
    const m = migrateStore(partial);
    assert.ok(m.technicians.length > 0);
    assert.equal(m.notifications.length, 0, 'a saved (empty) collection is respected');
  });
  test('recomputes derived counters that were tampered with', () => {
    const d = fresh();
    const bad = JSON.parse(JSON.stringify(d)) as StoreData;
    bad.properties[0].availableBeds = 999; bad.properties[0].totalBeds = 1;
    const m = migrateStore(bad as unknown as Record<string, unknown>);
    const beds = m.rooms.filter((r) => r.propertyId === m.properties[0].id).flatMap((r) => r.beds);
    assert.equal(m.properties[0].totalBeds, beds.length);
    assert.equal(m.properties[0].availableBeds, beds.filter((b) => b.status === 'vacant').length);
  });
});
