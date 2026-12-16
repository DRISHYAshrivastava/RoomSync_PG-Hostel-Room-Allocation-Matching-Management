import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { reviewStats } from '@/lib/reviews';

const OWNER = 'owner-rajesh', OTHER_OWNER = 'owner-manpreet', MGR1 = 'mgr-1', MGR2 = 'mgr-2', TENANT = 'tenant-demo', TECH = 'tech-seed-1', TECH_OFF = 'tech-seed-4';
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T }; };
const bad = (r: ops.OpResult<unknown>, p?: RegExp) => { assert.equal(r.ok, false); if (p && !r.ok) assert.match(r.error, p); };
const NEW = { propertyId: 'prop-1', propertyName: '', tenantId: TENANT, residentName: '', category: 'Electrical', title: 'Light flickers', description: 'Tube light flickers all night', photos: [] as string[], priority: 'medium' as const };

describe('Prompt 5: complaint lifecycle across resident, manager and owner', () => {
  test('submitted → seen → technician → visit → in progress → resolution → confirmed → closed', () => {
    let d = buildSeedStore();
    const r = ok(ops.addComplaint(d, TENANT, NEW)); d = r.data; const id = r.value;
    let c = d.complaints.find((x) => x.id === id)!;
    assert.equal(c.status, 'open'); assert.ok(c.roomNo && c.bed, 'room / bed kept for staff');

    d = ok(ops.updateComplaint(d, MGR1, id, { status: 'seen' })).data;
    d = ok(ops.updateComplaint(d, MGR1, id, { technicianId: TECH })).data;
    c = d.complaints.find((x) => x.id === id)!;
    assert.equal(c.status, 'assigned'); assert.equal(c.technician?.name, 'Sandeep Rawat');
    bad(ops.updateComplaint(d, MGR1, id, { status: 'resolved' }, 'done'), /cannot move/);
    const visit = new Date(Date.now() + 86400000).toISOString();
    d = ok(ops.updateComplaint(d, MGR1, id, { visitAt: visit })).data;
    assert.equal(d.complaints.find((x) => x.id === id)!.status, 'visit-scheduled');
    d = ok(ops.updateComplaint(d, OWNER, id, { status: 'in-progress' })).data;
    bad(ops.updateComplaint(d, MGR1, id, { status: 'resolved' }), /Describe/);
    d = ok(ops.updateComplaint(d, MGR1, id, { status: 'resolved' }, 'Replaced the tube light')).data;
    bad(ops.updateComplaint(d, MGR1, id, { status: 'closed' }), /cannot move/);
    d = ok(ops.updateComplaint(d, TENANT, id, { status: 'confirmed' }, 'Works now')).data;
    d = ok(ops.updateComplaint(d, MGR1, id, { status: 'closed' })).data;
    c = d.complaints.find((x) => x.id === id)!;
    assert.equal(c.status, 'closed');
    assert.deepEqual(c.updates.map((u) => u.status), ['open', 'seen', 'assigned', 'visit-scheduled', 'in-progress', 'resolved', 'confirmed', 'closed']);

    // The same timeline is visible to all three roles.
    for (const who of [TENANT, MGR1, OWNER]) {
      const seen = viewFor(d, who).complaints.find((x) => x.id === id);
      assert.ok(seen, `${who} sees the complaint`); assert.equal(seen!.updates.length, 8);
      assert.equal(seen!.technician?.name, 'Sandeep Rawat');
    }
    // Notifications reached the other side at each step.
    assert.ok(d.notifications.some((n) => n.recipientId === TENANT && n.refId === id && /Visit scheduled/.test(n.title)));
    assert.ok(d.notifications.some((n) => n.recipientId === OWNER && n.refId === id));
    assert.ok(d.notifications.some((n) => n.recipientId === MGR1 && n.refId === id && /confirmed/i.test(n.body)));
  });
  test('the resident can reopen, and must say why', () => {
    let d = buildSeedStore();
    const id = ok(ops.addComplaint(d, TENANT, NEW)); d = id.data;
    d = ok(ops.updateComplaint(d, MGR1, id.value, { status: 'in-progress' })).data;
    d = ok(ops.updateComplaint(d, MGR1, id.value, { status: 'resolved' }, 'Fixed')).data;
    bad(ops.updateComplaint(d, TENANT, id.value, { status: 'open' }), /still wrong/);
    d = ok(ops.updateComplaint(d, TENANT, id.value, { status: 'open' }, 'Still flickering')).data;
    assert.equal(d.complaints.find((x) => x.id === id.value)!.status, 'reopened');
    d = ok(ops.updateComplaint(d, MGR1, id.value, { status: 'seen' })).data;
  });
  test('technician and visit rules, and who may act', () => {
    let d = buildSeedStore();
    const r = ok(ops.addComplaint(d, TENANT, NEW)); d = r.data; const id = r.value;
    bad(ops.updateComplaint(d, MGR1, id, { visitAt: new Date().toISOString() }), /Assign a technician/);
    bad(ops.updateComplaint(d, MGR1, id, { technicianId: TECH_OFF }), /off duty/);
    bad(ops.updateComplaint(d, MGR1, id, { technicianId: 'tech-seed-5' }), /serves this property/);
    bad(ops.updateComplaint(d, MGR2, id, { status: 'seen' }), /assigned/i);           // manager of another property
    bad(ops.updateComplaint(d, OTHER_OWNER, id, { status: 'seen' }));                 // another owner
    bad(ops.updateComplaint(d, TENANT, id, { status: 'confirmed' }), /resolution/);    // resident cannot skip steps
    bad(ops.updateComplaint(d, TENANT, id, { technicianId: TECH } as never), /only confirm or reopen/);
    d = ok(ops.updateComplaint(d, MGR1, id, { technicianId: TECH })).data;
    bad(ops.updateComplaint(d, MGR1, id, { visitAt: 'not-a-date' }), /valid visit/);
  });
});

describe('Prompt 5: anonymous reviews from the owner and manager view', () => {
  const REV = { propertyId: 'prop-1', tenantId: TENANT, tenantName: '', rating: 4, cleanliness: 5, food: 3, safety: 4, text: 'Quiet floor and clean rooms', photos: [] as string[] };
  test('an anonymous review exposes nothing identifying to the owner or manager', () => {
    let d = buildSeedStore();
    d = ok(ops.addReview(d, TENANT, { ...REV, anonymous: true })).data;
    const who = d.accounts.find((a) => a.id === TENANT)!;
    const res = d.residents.find((r) => r.tenantId === TENANT)!;
    for (const viewer of [OWNER, MGR1]) {
      const v = viewFor(d, viewer);
      const mine = v.reviews.filter((r) => r.text === REV.text);
      assert.equal(mine.length, 1);
      const blob = JSON.stringify(mine[0]);
      for (const secret of [who.name, who.id, who.email, res.name, res.id, res.roomNo, `"${res.bed}"`, who.avatarRef ?? 'zz-none']) assert.ok(!blob.includes(secret), `${viewer} must not see ${secret}`);
      assert.equal(mine[0].tenantName, 'Anonymous resident');
    }
    // The author still sees their own review.
    assert.equal(viewFor(d, TENANT).reviews.find((r) => r.text === REV.text)!.tenantId, TENANT);
  });
  test('named reviews show the name, and nobody can change the choice afterwards', () => {
    let d = buildSeedStore();
    d = ok(ops.addReview(d, TENANT, { ...REV, anonymous: false })).data;
    assert.equal(viewFor(d, OWNER).reviews.find((r) => r.text === REV.text)!.tenantName.length > 0, true);
    assert.ok(!('setReviewAnonymity' in ops) && !('updateReview' in ops), 'there is no operation for owners to change the choice');
    // A re-post by the resident archives the old one; the owner never gets to edit it.
    const again = ok(ops.addReview(d, TENANT, { ...REV, text: 'Updated review text here', anonymous: true })).data;
    assert.equal(again.reviews.filter((r) => r.tenantId === TENANT && !r.archived).length, 1);
  });
  test('averages are computed from the real review records', () => {
    let d = buildSeedStore();
    const before = reviewStats(d.reviews.filter((r) => r.propertyId === 'prop-1'));
    d = ok(ops.addReview(d, TENANT, { ...REV, rating: 1, anonymous: true })).data;
    const after = reviewStats(d.reviews.filter((r) => r.propertyId === 'prop-1'));
    assert.equal(after.count, before.count + (d.reviews.filter((r) => r.tenantId === TENANT && r.archived).length ? 0 : 1));
    const manual = d.reviews.filter((r) => r.propertyId === 'prop-1' && !r.archived);
    assert.equal(after.rating, Math.round((manual.reduce((a, r) => a + r.rating, 0) / manual.length) * 10) / 10);
    assert.deepEqual(reviewStats([]), { count: 0, rating: 0, cleanliness: 0, food: 0, safety: 0, anonymous: 0 });
  });
});
