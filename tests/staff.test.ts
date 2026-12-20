import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';

const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T }; };
const bad = (r: ops.OpResult<unknown>, p?: RegExp) => { assert.equal(r.ok, false); if (p && !r.ok) assert.match(r.error, p); };

describe('staff and technician management', () => {
  test('owner and manager can add, edit and remove staff, and removal keeps history', () => {
    let d = buildSeedStore();
    const a = ok(ops.addTechnician(d, 'mgr-1', { name: 'Ravi Kumar', skill: 'Cook', phone: '+91 90000 33301', propertyIds: ['prop-1'] })); d = a.data;
    d = ok(ops.updateTechnician(d, 'owner-rajesh', a.value, { name: 'Ravi K.', phone: '+91 90000 33302' })).data;
    assert.equal(d.technicians.find((t) => t.id === a.value)!.phone, '+91 90000 33302');
    bad(ops.updateTechnician(d, 'owner-rajesh', a.value, { name: 'R' }), /name/i);
    bad(ops.updateTechnician(d, 'owner-rajesh', a.value, { phone: '12' }), /phone/i);
    d = ok(ops.removeTechnician(d, 'mgr-1', a.value)).data;
    const t = d.technicians.find((x) => x.id === a.value)!;
    assert.equal(t.active, false); assert.ok(t.removedAt);
  });
  test('cannot remove staff on an open complaint, and removed staff cannot be assigned', () => {
    let d = buildSeedStore();
    const c = ok(ops.addComplaint(d, 'tenant-demo', { propertyId: 'prop-1', propertyName: '', tenantId: 'tenant-demo', residentName: '', category: 'Electrical', title: 'Fan', description: 'Fan is broken', photos: [], priority: 'low' })); d = c.data;
    d = ok(ops.updateComplaint(d, 'mgr-1', c.value, { technicianId: 'tech-seed-1' })).data;
    bad(ops.removeTechnician(d, 'owner-rajesh', 'tech-seed-1'), /open complaint/);
    d = ok(ops.updateComplaint(d, 'mgr-1', c.value, { status: 'in-progress' })).data;
    d = ok(ops.updateComplaint(d, 'mgr-1', c.value, { status: 'resolved' }, 'Replaced')).data;
    d = ok(ops.removeTechnician(d, 'owner-rajesh', 'tech-seed-1')).data;
    assert.equal(d.complaints.find((x) => x.id === c.value)!.technician?.name, 'Sandeep Rawat', 'history keeps the name');
    const c2 = ok(ops.addComplaint(d, 'tenant-demo', { propertyId: 'prop-1', propertyName: '', tenantId: 'tenant-demo', residentName: '', category: 'Electrical', title: 'Light', description: 'Light is broken', photos: [], priority: 'low' }));
    bad(ops.updateComplaint(c2.data, 'mgr-1', c2.value, { technicianId: 'tech-seed-1' }), /serves this property/);
  });
  test('isolation: other owners and other managers cannot touch or see this staff', () => {
    const d = buildSeedStore();
    bad(ops.removeTechnician(d, 'owner-manpreet', 'tech-seed-1'));
    bad(ops.updateTechnician(d, 'mgr-3', 'tech-seed-1', { name: 'Hacker' }));
    bad(ops.removeTechnician(d, 'tenant-demo', 'tech-seed-1'));
    assert.ok(!viewFor(d, 'owner-manpreet').technicians.some((t) => t.id === 'tech-seed-1'));
    assert.ok(!viewFor(d, 'mgr-3').technicians.some((t) => t.id === 'tech-seed-1'));
  });
});
