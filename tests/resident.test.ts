import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { migrateStore } from '@/lib/migrate';
import { findAllocationConflicts } from '@/lib/storeCore';
import { activeStayOf, accommodationHistory, moveOptions, enquiryHistory, stayNotices } from '@/lib/resident';

const OWNER = 'owner-rajesh', MGR1 = 'mgr-1', TENANT = 'tenant-demo', OTHER_OWNER = 'owner-manpreet';
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: ops.OpResult<unknown>, pattern?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (pattern && !r.ok) assert.match(r.error, pattern); };
const FUTURE = '2027-03-01';

const enquiryInput = (over: object = {}) => ({ propertyId: 'prop-2', propertyName: '', propertyImage: '', propertyLocality: '', monthlyRent: 7000, tenantId: TENANT, tenantName: 'Demo Tenant', tenantEmail: 't@x.test', tenantPhone: '+91 98765 43210', tenantCollege: 'PU', ownerId: OWNER, ownerName: 'Demo Owner', message: 'Interested in a visit', preferredMoveInDate: '2027-01-15', ...over });

describe('checkout request -> approval -> history (the stage test)', () => {
  test('resident requests, manager approves, bed is free, stay is archived with documents and payments intact', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    const before = activeStayOf(TENANT, viewFor(d0, TENANT));
    assert.ok(before, 'the demo tenant starts with a real active stay');
    const docsBefore = d0.documents.filter((x) => x.residentId === me.id).length;
    const paysBefore = d0.payments.filter((x) => x.residentId === me.id);
    assert.ok(docsBefore > 0 && paysBefore.length > 0);

    mustFail(ops.requestCheckout(d0, TENANT, { reason: 'x', proposedDate: FUTURE }), /why/);
    mustFail(ops.requestCheckout(d0, TENANT, { reason: 'Course ended', proposedDate: '2020-01-01' }), /past/);
    const req = ok(ops.requestCheckout(d0, TENANT, { reason: 'Course ended, going home', proposedDate: FUTURE }));
    mustFail(ops.requestCheckout(req.data, TENANT, { reason: 'Again please', proposedDate: FUTURE }), /pending/);
    // Nothing moves until a decision.
    assert.equal(req.data.residents.find((r) => r.id === me.id)!.status, 'active');
    assert.ok(req.data.notifications.some((n) => n.recipientId === MGR1 && n.type === 'checkout' && n.href === '/manager/resident-requests'));
    assert.ok(req.data.notifications.some((n) => n.recipientId === OWNER && n.type === 'checkout' && n.href === '/owner/resident-requests'));

    // Wrong people cannot decide it.
    mustFail(ops.decideCheckout(req.data, TENANT, req.value, 'approved'));
    mustFail(ops.decideCheckout(req.data, OTHER_OWNER, req.value, 'approved'));
    mustFail(ops.decideCheckout(req.data, MGR1, req.value, 'rejected'), /reason/);

    const done = ok(ops.decideCheckout(req.data, MGR1, req.value, 'approved'));
    const d = done.data;
    const room = d.rooms.find((r) => r.id === me.roomId)!;
    assert.equal(room.beds.find((b) => b.label === me.bed)!.status, 'vacant', 'bed is vacant');
    assert.equal(room.beds.find((b) => b.label === me.bed)!.residentId, undefined);
    assert.equal(d.properties.find((p) => p.id === me.propertyId)!.availableBeds, d0.properties.find((p) => p.id === me.propertyId)!.availableBeds + 1);
    const stay = d.stays.find((s) => s.residentId === me.id)!;
    assert.equal(stay.status, 'checked-out'); assert.equal(stay.actualCheckout, FUTURE);
    assert.equal(d.residents.find((r) => r.id === me.id)!.status, 'checked-out', 'archived, not deleted');
    assert.equal(d.residents.length, d0.residents.length); assert.equal(d.stays.length, d0.stays.length);
    assert.equal(d.documents.filter((x) => x.residentId === me.id).length, docsBefore, 'documents kept');
    assert.deepEqual(d.payments.filter((x) => x.residentId === me.id), paysBefore, 'payments kept');
    assert.equal(d.complaints.filter((c) => c.tenantId === TENANT).length, d0.complaints.filter((c) => c.tenantId === TENANT).length, 'complaints kept');
    assert.ok(d.accounts.find((a) => a.id === TENANT && a.status === 'active'), 'the resident account stays');
    assert.deepEqual(findAllocationConflicts(d), []);

    // Tenant's own view: no false active stay, but the stay is in Accommodation History with everything attached.
    const v = viewFor(d, TENANT);
    assert.equal(activeStayOf(TENANT, v), null, 'never a false active stay');
    const hist = accommodationHistory(v, TENANT);
    const entry = hist.find((h) => h.stay.id === stay.id)!;
    assert.ok(entry, 'stay appears in Accommodation History');
    assert.equal(entry.current, false);
    assert.equal(entry.documents, docsBefore); assert.equal(entry.payments, paysBefore.length);
    assert.equal(v.payments.filter((p) => p.residentId === me.id).length, paysBefore.length);
    assert.equal(v.documents.filter((x) => x.residentId === me.id).length, docsBefore);
    // They can still sign in, and the freed bed is a real vacancy for someone else.
    assert.equal(ops.authenticate(d, 'tenant@roomsync.com', '123').ok, true);
    assert.ok(d.notifications.some((n) => n.recipientId === TENANT && /approved/i.test(n.title)));
  });

  test('a rejected checkout needs a reason and changes nothing; a resident can cancel a pending one', () => {
    const d0 = buildSeedStore();
    const req = ok(ops.requestCheckout(d0, TENANT, { reason: 'Maybe moving', proposedDate: FUTURE }));
    const rej = ok(ops.decideCheckout(req.data, OWNER, req.value, 'rejected', 'Please stay until the notice period ends'));
    assert.equal(rej.data.residents.find((r) => r.tenantId === TENANT)!.status, 'active');
    assert.equal(rej.data.checkoutRequests.find((q) => q.id === req.value)!.decisionNote, 'Please stay until the notice period ends');
    assert.equal(viewFor(rej.data, TENANT).checkoutRequests.find((q) => q.id === req.value)!.status, 'rejected');
    const again = ok(ops.requestCheckout(rej.data, TENANT, { reason: 'Moving for sure', proposedDate: FUTURE }));
    const cancelled = ok(ops.cancelCheckout(again.data, TENANT, again.value));
    assert.equal(cancelled.data.checkoutRequests.find((q) => q.id === again.value)!.status, 'cancelled');
  });
});

describe('roommate change', () => {
  const vacantIn = (d: StoreData, pid: string) => d.rooms.filter((r) => r.propertyId === pid).flatMap((r) => r.beds.filter((b) => b.status === 'vacant').map((b) => ({ roomId: r.id, bed: b.label })));

  test('alternatives are shown only when allowed and only for real vacancies', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    const v = viewFor(d0, TENANT);
    const opt = moveOptions(v.residents.find((r) => r.id === me.id)!, v);
    assert.equal(opt.allowed, true);
    assert.deepEqual(opt.options.map((o) => `${o.roomId}|${o.bed}`).sort(), vacantIn(d0, me.propertyId).map((o) => `${o.roomId}|${o.bed}`).sort());
    assert.ok(opt.options.every((o) => d0.rooms.find((r) => r.id === o.roomId)!.beds.find((b) => b.label === o.bed)!.status === 'vacant'));
    // Fill every vacant bed in the property: there must be no alternatives, not invented ones.
    let d = d0;
    for (const o of vacantIn(d0, me.propertyId)) d = ok(ops.allocateResident(d, MGR1, { roomId: o.roomId, bedLabel: o.bed, person: { name: `Filler ${o.roomId}${o.bed}`, phone: '+91 90000 77777', email: `f-${o.roomId}-${o.bed}@x.test` } })).data;
    const v2 = viewFor(d, TENANT);
    const full = moveOptions(v2.residents.find((r) => r.id === me.id)!, v2);
    assert.equal(full.allowed, true); assert.equal(full.options.length, 0);
    // A pending checkout blocks the change.
    const co = ok(ops.requestCheckout(d0, TENANT, { reason: 'Leaving soon', proposedDate: FUTURE }));
    const v3 = viewFor(co.data, TENANT);
    const blocked = moveOptions(v3.residents.find((r) => r.id === me.id)!, v3);
    assert.equal(blocked.allowed, false); assert.deepEqual(blocked.options, []);
    mustFail(ops.requestRoommateChange(co.data, TENANT, { reason: 'Want a new room' }), /checkout/);
  });

  test('approval moves the resident, frees the old bed, and a bed can never be allocated twice', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    const target = vacantIn(d0, me.propertyId)[0];
    const req = ok(ops.requestRoommateChange(d0, TENANT, { reason: 'Sleep schedules clash', preferredRoomId: target.roomId, preferredBed: target.bed }));
    mustFail(ops.requestRoommateChange(req.data, TENANT, { reason: 'Second request' }), /pending/);
    mustFail(ops.decideRoommateChange(req.data, TENANT, req.value, 'approved'));
    mustFail(ops.decideRoommateChange(req.data, OTHER_OWNER, req.value, 'approved'));
    mustFail(ops.decideRoommateChange(req.data, MGR1, req.value, 'rejected'), /reason/);
    // Someone else takes the bed first: approval must be refused, never double-allocate.
    const taken = ok(ops.allocateResident(req.data, MGR1, { roomId: target.roomId, bedLabel: target.bed, person: { name: 'Quick Joiner', phone: '+91 90000 66666', email: 'quick@x.test' } })).data;
    mustFail(ops.decideRoommateChange(taken, MGR1, req.value, 'approved'), /already allocated/);
    assert.deepEqual(findAllocationConflicts(taken), []);
    // With the bed still free it works.
    const approved = ok(ops.decideRoommateChange(req.data, OWNER, req.value, 'approved')).data;
    const moved = approved.residents.find((r) => r.id === me.id)!;
    assert.equal(moved.roomId, target.roomId); assert.equal(moved.bed, target.bed);
    assert.equal(approved.rooms.find((r) => r.id === me.roomId)!.beds.find((b) => b.label === me.bed)!.status, 'vacant');
    assert.equal(approved.rooms.find((r) => r.id === target.roomId)!.beds.find((b) => b.label === target.bed)!.residentId, me.id);
    assert.equal(approved.stays.find((s) => s.residentId === me.id && s.status !== 'checked-out')!.previousBeds!.length, 1);
    assert.deepEqual(findAllocationConflicts(approved), []);
  });
});

describe('enquiry flow: shared record, statuses, thread, visit, withdraw', () => {
  const start = () => ok(ops.addEnquiry(buildSeedStore(), TENANT, enquiryInput()));

  test('timeline, viewed, response, reschedule and rejection reason live on one record', () => {
    const e0 = start(); const id = e0.value;
    assert.equal(e0.data.enquiries.find((e) => e.id === id)!.timeline![0].status, 'pending');
    const viewed = ok(ops.markEnquiryViewed(e0.data, OWNER, id)).data;
    assert.equal(viewed.enquiries.find((e) => e.id === id)!.status, 'viewed');
    assert.ok(viewed.notifications.some((n) => n.recipientId === TENANT && /viewed/i.test(n.title)));
    const again = ok(ops.markEnquiryViewed(viewed, OWNER, id)).data; // idempotent
    assert.equal(again.enquiries.find((e) => e.id === id)!.timeline!.length, viewed.enquiries.find((e) => e.id === id)!.timeline!.length);
    mustFail(ops.markEnquiryViewed(e0.data, TENANT, id)); mustFail(ops.markEnquiryViewed(e0.data, MGR1, id), /assigned/);
    const acc = ok(ops.updateEnquiryStatus(viewed, OWNER, id, 'accepted', undefined, 'A bed is free from the 1st.')).data;
    assert.equal(acc.enquiries.find((e) => e.id === id)!.ownerResponse, 'A bed is free from the 1st.');
    const sched = ok(ops.updateEnquiryStatus(acc, OWNER, id, 'visit-scheduled', '2027-01-10 11:00 AM')).data;
    assert.equal(sched.enquiries.find((e) => e.id === id)!.status, 'visit-scheduled');
    const resched = ok(ops.updateEnquiryStatus(sched, OWNER, id, 'visit-scheduled', '2027-01-12 04:00 PM')).data;
    const r = resched.enquiries.find((e) => e.id === id)!;
    assert.equal(r.status, 'rescheduled'); assert.equal(r.visitDate, '2027-01-12 04:00 PM');
    assert.deepEqual(r.timeline!.map((t) => t.status).filter(Boolean), ['pending', 'viewed', 'accepted', 'visit-scheduled', 'rescheduled']);
    const tv = viewFor(resched, TENANT).enquiries.find((e) => e.id === id)!;
    assert.equal(tv.status, 'rescheduled');
    assert.equal(viewFor(resched, OWNER).enquiries.find((e) => e.id === id)!.timeline!.length, r.timeline!.length, 'tenant and owner read the same record');
    mustFail(ops.updateEnquiryStatus(resched, OWNER, id, 'withdrawn'), /tenant/);
    const rej = ok(ops.updateEnquiryStatus(e0.data, OWNER, id, 'rejected', undefined, 'No bed before March')).data;
    assert.equal(rej.enquiries.find((e) => e.id === id)!.rejectionReason, 'No bed before March');
    mustFail(ops.updateEnquiryStatus(e0.data, OWNER, id, 'rejected'), /reason/);
    mustFail(ops.updateEnquiryStatus(rej, OWNER, id, 'accepted'), /closed/);
    mustFail(ops.cancelEnquiry(rej, TENANT, id), /declined/);
  });

  test('conversation thread: only the tenant and people who operate the property, closed enquiries are read-only', () => {
    const e0 = start(); const id = e0.value;
    const t1 = ok(ops.sendEnquiryMessage(e0.data, TENANT, id, 'Is there a mess?')).data;
    const t2 = ok(ops.sendEnquiryMessage(t1, OWNER, id, 'Yes, veg and non-veg.')).data;
    assert.deepEqual(t2.enquiries.find((e) => e.id === id)!.thread!.map((m) => m.role), ['tenant', 'owner']);
    assert.ok(t2.notifications.some((n) => n.recipientId === TENANT && n.type === 'enquiry' && /mess|veg/i.test(n.body) && n.href === `/tenant/requests/${id}`));
    mustFail(ops.sendEnquiryMessage(t2, OTHER_OWNER, id, 'hi')); mustFail(ops.sendEnquiryMessage(t2, MGR1, id, 'hi'), /assigned/);
    mustFail(ops.sendEnquiryMessage(t2, TENANT, id, '   '), /message/i);
    const w = ok(ops.cancelEnquiry(t2, TENANT, id, 'Found a place')).data;
    mustFail(ops.sendEnquiryMessage(w, TENANT, id, 'wait'), /closed/);
    // Another tenant cannot see or write it.
    assert.equal(viewFor(t2, 'owner-manpreet').enquiries.some((e) => e.id === id), false);
  });

  test('tenant changes visit details and withdraws where allowed; withdrawn stays in history', () => {
    const e0 = start(); const id = e0.value;
    mustFail(ops.updateVisitPreference(e0.data, TENANT, id, { date: '2020-01-01' }), /past/);
    mustFail(ops.updateVisitPreference(e0.data, OWNER, id, { date: FUTURE }));
    const up = ok(ops.updateVisitPreference(e0.data, TENANT, id, { date: FUTURE, time: '17:00', note: 'After college', moveInDate: '2027-03-10' })).data;
    const e = up.enquiries.find((x) => x.id === id)!;
    assert.deepEqual(e.preferredVisit, { date: FUTURE, time: '17:00', note: 'After college' }); assert.equal(e.preferredMoveInDate, '2027-03-10');
    assert.ok(up.notifications.some((n) => n.recipientId === OWNER && n.type === 'visit'));
    const w = ok(ops.cancelEnquiry(up, TENANT, id, 'Changed plans')).data;
    const we = w.enquiries.find((x) => x.id === id)!;
    assert.equal(we.status, 'withdrawn'); assert.equal(we.archived, true); assert.equal(we.withdrawReason, 'Changed plans');
    assert.equal(w.enquiries.length, up.enquiries.length, 'never deleted');
    mustFail(ops.updateVisitPreference(w, TENANT, id, { date: FUTURE }), /closed/);
    mustFail(ops.cancelEnquiry(w, TENANT, id), /already/);
    const mine = enquiryHistory(viewFor(w, TENANT).enquiries, TENANT);
    assert.ok(mine.closed.some((x) => x.id === id) && !mine.open.some((x) => x.id === id));
    // The same property can be enquired about again after a withdrawal.
    ok(ops.addEnquiry(w, TENANT, enquiryInput()));
    // A completed enquiry cannot be withdrawn.
    const f = ok(ops.updateEnquiryStatus(ok(ops.updateEnquiryStatus(e0.data, OWNER, id, 'visit-scheduled', 'Sat 11:00')).data, OWNER, id, 'completed')).data;
    mustFail(ops.cancelEnquiry(f, TENANT, id), /allocated/);
  });

  test('old saved enquiries get a timeline from their real dates when migrated', () => {
    const seed = buildSeedStore();
    const stripped = JSON.parse(JSON.stringify(seed)) as StoreData;
    stripped.enquiries = stripped.enquiries.map(({ timeline: _t, thread: _h, ...e }) => { void _t; void _h; return e as typeof e; });
    const migrated = migrateStore(stripped as unknown as Record<string, unknown>);
    for (const e of migrated.enquiries) { assert.ok(e.timeline && e.timeline.length >= 1); assert.equal(e.timeline![0].at, e.createdAt); assert.ok(Array.isArray(e.thread)); }
  });
});

describe('privacy of public listings', () => {
  test('private phone numbers and ID documents never reach people who do not operate the property', () => {
    const d = buildSeedStore();
    const stranger = viewFor(d, 'tenant-demo');
    const signedOut = viewFor(d, null);
    for (const v of [stranger, signedOut, viewFor(d, OTHER_OWNER)].filter((x, i) => i < 3)) {
      const foreign = v.properties.filter((p) => p.ownerId !== v.actor?.id && !(v.actor?.role === 'manager'));
      assert.ok(foreign.length > 0);
      assert.ok(foreign.every((p) => p.ownerPhone === ''), 'no listing phone');
      assert.ok(foreign.every((p) => !('currentOccupantIds' in p)));
    }
    // Owner and assigned manager keep it.
    assert.ok(viewFor(d, OWNER).properties.filter((p) => p.ownerId === OWNER).every((p) => p.ownerPhone !== ''));
    assert.ok(viewFor(d, MGR1).properties.find((p) => p.id === 'prop-1')!.ownerPhone !== '');
    assert.equal(viewFor(d, MGR1).properties.find((p) => p.id === 'prop-2')!.ownerPhone, '', 'unassigned property stays private for a manager');
    // ID proofs and documents of residents are invisible to the signed-out public and to other tenants.
    assert.equal(signedOut.documents.length, 0);
    const other = ok(ops.registerResident(d, OWNER, { name: 'Other Tenant', email: 'other.tenant@x.test', phone: '+91 90000 12121', emergencyContact: '+91 90000 13131', occupation: 'Student', roomId: d.rooms.find((r) => r.propertyId === 'prop-2' && r.beds.some((b) => b.status === 'vacant'))!.id, bedLabel: d.rooms.find((r) => r.propertyId === 'prop-2' && r.beds.some((b) => b.status === 'vacant'))!.beds.find((b) => b.status === 'vacant')!.label, durationMonths: 6 }));
    const ov = viewFor(other.data, other.value.accountId);
    assert.ok(ov.documents.every((x) => x.residentId !== d.residents.find((r) => r.tenantId === TENANT)!.id));
    assert.ok(ov.accounts.every((a) => a.id === other.value.accountId));
    // Bed grids do not reveal who sleeps where to outsiders.
    assert.ok(signedOut.rooms.every((r) => r.beds.every((b) => !b.residentId)));
  });

  test('roommates are shown without phone, rent or documents', () => {
    const d = buildSeedStore();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const v = viewFor(d, TENANT);
    const mates = v.residents.filter((r) => r.roomId === me.roomId && r.id !== me.id);
    for (const m of mates) { assert.equal(m.phone, ''); assert.equal(m.rent, 0); assert.equal(m.docs.idProof, false); }
  });
});

describe('search history', () => {
  test('saved searches keep their filters, survive clearing, and are private to the tenant', () => {
    const d0 = buildSeedStore();
    mustFail(ops.addSearchHistory(d0, TENANT, { query: '', filters: {} }), /Nothing/);
    mustFail(ops.addSearchHistory(d0, OWNER, { query: 'x' }));
    const a = ok(ops.addSearchHistory(d0, TENANT, { query: 'Sector 17', filters: { maxBudget: '9000', food: 'vegetarian' }, resultCount: 3 })).data;
    const mine = viewFor(a, TENANT).searchHistory;
    const e = mine.find((h) => h.query === 'Sector 17')!;
    assert.deepEqual(e.filters, { maxBudget: '9000', food: 'vegetarian' }); assert.equal(e.resultCount, 3);
    const same = ok(ops.addSearchHistory(a, TENANT, { query: 'Sector 17', filters: { maxBudget: '9000', food: 'vegetarian' } })).data;
    assert.equal(same.searchHistory.length, a.searchHistory.length, 'same search twice in a row is stored once');
    const saved = ok(ops.saveSearch(a, TENANT, { id: e.id, label: 'Cheap veg PG' })).data;
    assert.equal(saved.searchHistory.find((h) => h.id === e.id)!.saved, true);
    const fresh = ok(ops.saveSearch(saved, TENANT, { query: 'Kharar', filters: { locality: 'Kharar' }, label: 'CU area' })).data;
    mustFail(ops.saveSearch(fresh, TENANT, {}), /first/);
    const cleared = ok(ops.clearSearchHistory(fresh, TENANT)).data;
    assert.deepEqual(cleared.searchHistory.filter((h) => h.tenantId === TENANT).map((h) => h.query).sort(), ['Kharar', 'Sector 17']);
    assert.equal(viewFor(fresh, OWNER).searchHistory.length, 0);
    mustFail(ops.removeSearchHistoryEntry(fresh, 'owner-rajesh', e.id));
    const gone = ok(ops.removeSearchHistoryEntry(fresh, TENANT, e.id)).data;
    assert.equal(gone.searchHistory.some((h) => h.id === e.id), false);
  });
});

describe('home: active stay only when real', () => {
  test('an account with no stay, or only a closed one, gets no active stay', () => {
    const d = buildSeedStore();
    const reg = ok(ops.registerResident(d, OWNER, { name: 'New Person', email: 'new.person@x.test', phone: '+91 90000 45454', emergencyContact: '+91 90000 46464', occupation: 'Student', roomId: d.rooms.find((r) => r.propertyId === 'prop-2' && r.beds.some((b) => b.status === 'vacant'))!.id, bedLabel: d.rooms.find((r) => r.propertyId === 'prop-2' && r.beds.some((b) => b.status === 'vacant'))!.beds.find((b) => b.status === 'vacant')!.label, durationMonths: 6 }));
    const acct = reg.value.accountId;
    const a1 = activeStayOf(acct, viewFor(reg.data, acct));
    assert.ok(a1 && a1.resident.name === 'New Person' && a1.stay);
    const out = ok(ops.checkOutResident(reg.data, OWNER, reg.value.residentId)).data;
    assert.equal(activeStayOf(acct, viewFor(out, acct)), null);
    assert.equal(accommodationHistory(viewFor(out, acct), acct).length, 1);
    assert.equal(activeStayOf(null, viewFor(out, null)), null);
    assert.equal(activeStayOf('owner-rajesh', viewFor(out, 'owner-rajesh')), null);
    // Notices come only from real records.
    const v = viewFor(d, TENANT); const me = v.residents.find((r) => r.tenantId === TENANT)!;
    const n = stayNotices(me, v, '2026-12-17');
    assert.ok(n.length > 0 && n.every((x) => x.text.length > 0));
    const none = stayNotices(me, { payments: [], documents: [], complaints: [], checkoutRequests: [], roommateChangeRequests: [], notifications: [] }, '2026-12-17');
    assert.deepEqual(none, []);
  });
});
