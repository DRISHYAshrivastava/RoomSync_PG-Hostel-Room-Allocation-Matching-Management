import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';

const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: { ok: boolean; error?: string }, p?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (p && !r.ok) assert.match(r.error ?? '', p); };
const person = { name: 'Neha Owner', email: 'Neha.Owner@Example.test', phone: '+91 90000 11122', password: 'secret1' };

describe('owner and tenant sign-up', () => {
  test('a new owner can create an account and sign in as an owner', () => {
    const d = ok(ops.registerOwner(buildSeedStore(), person)).data;
    const a = d.accounts.find((x) => x.email === 'neha.owner@example.test');
    assert.equal(a?.role, 'owner'); assert.equal(a?.status, 'active');
    const r = ops.authenticate(d, 'neha.owner@example.test', 'secret1', 'owner');
    assert.equal(r.ok, true);
    assert.equal(d.properties.filter((p) => p.ownerId === a!.id).length, 0, 'starts with no properties');
  });
  test('weak passwords, duplicate emails and bad input are refused', () => {
    const d0 = buildSeedStore();
    mustFail(ops.registerOwner(d0, { ...person, password: '123' }), /at least 6/);
    mustFail(ops.registerOwner(d0, { ...person, email: 'owner@roomsync.com' }), /already exists/);
    mustFail(ops.registerOwner(d0, { ...person, email: 'nope' }), /valid email/);
    mustFail(ops.registerTenant(d0, { ...person, phone: '12' }), /phone/);
  });
  test('a tenant account is created with the tenant role', () => {
    const d = ok(ops.registerTenant(buildSeedStore(), person)).data;
    assert.equal(ops.authenticate(d, person.email, 'secret1', 'tenant').ok, true);
  });
});

describe('role-checked login', () => {
  test('the right role signs in, the wrong block is refused with a helpful message', () => {
    const d = buildSeedStore();
    assert.equal(ops.authenticate(d, 'owner@roomsync.com', '123', 'owner').ok, true);
    mustFail(ops.authenticate(d, 'owner@roomsync.com', '123', 'manager'), /an Owner account/);
    mustFail(ops.authenticate(d, 'admin@roomsync.com', '123', 'tenant'), /Admin account/);
  });
  test('a wrong password never reveals which role the email has', () => {
    mustFail(ops.authenticate(buildSeedStore(), 'owner@roomsync.com', 'wrong', 'manager'), /Incorrect email or password/);
  });
});

describe('manager registration is tied to an owner email', () => {
  const form = { name: 'Mohit Manager', email: 'mohit.mgr@example.test', phone: '+91 90000 33344', password: 'mgrpass1' };
  test('an unknown owner email is refused', () => {
    mustFail(ops.submitManagerRegistration(buildSeedStore(), { ...form, ownerEmail: 'nobody@example.test' }), /No owner account found/);
  });
  test('a newly registered owner can receive, approve and link a manager', () => {
    let d = ok(ops.registerOwner(buildSeedStore(), person)).data;
    const owner = d.accounts.find((a) => a.email === 'neha.owner@example.test')!;
    const sub = ok(ops.submitManagerRegistration(d, { ...form, ownerEmail: 'NEHA.OWNER@example.test' }));
    d = sub.data;
    assert.ok(d.notifications.some((n) => n.recipientId === owner.id && n.type === 'registration'), 'the owner is told');
    mustFail(ops.authenticate(d, form.email, 'mgrpass1', 'manager'), /waiting for the owner/);
    const appr = ok(ops.decideManagerRegistration(d, owner.id, sub.value, 'approved'));
    const mgr = appr.data.accounts.find((a) => a.email === form.email)!;
    assert.equal(mgr.ownerId, owner.id);
    assert.equal(mgr.password, 'mgrpass1', 'the manager keeps the password they chose');
    assert.equal(appr.data.managerRegistrations.find((r) => r.id === sub.value)?.password, undefined, 'the stored copy is dropped');
    assert.equal(ops.authenticate(appr.data, form.email, 'mgrpass1', 'manager').ok, true);
  });
  test('only the chosen owner can approve the request', () => {
    const d = ok(ops.submitManagerRegistration(buildSeedStore(), { ...form, ownerEmail: 'owner@roomsync.com' }));
    mustFail(ops.decideManagerRegistration(d.data, 'owner-manpreet', d.value, 'approved'), /requests sent to you/);
  });
});

describe('owner-created manager accounts', () => {
  test('the owner sets the manager password', () => {
    const d0 = buildSeedStore();
    const pid = d0.properties.find((p) => p.ownerId === 'owner-rajesh')!.id;
    mustFail(ops.addManager(d0, 'owner-rajesh', 'owner-rajesh', { name: 'Ravi Kumar', email: 'ravi@example.test', phone: '+91 90000 99911', password: '12', propertyId: pid }), /at least 6/);
    const d = ok(ops.addManager(d0, 'owner-rajesh', 'owner-rajesh', { name: 'Ravi Kumar', email: 'ravi@example.test', phone: '+91 90000 99911', password: 'ravipass1', propertyId: pid })).data;
    assert.equal(ops.authenticate(d, 'ravi@example.test', 'ravipass1', 'manager').ok, true);
    mustFail(ops.authenticate(d, 'ravi@example.test', '123', 'manager'), /Incorrect/);
  });
});
