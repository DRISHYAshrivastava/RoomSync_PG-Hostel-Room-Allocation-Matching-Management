import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';

describe('profile photo and details', () => {
  test('owner, manager and resident can set, change and remove their own photo', () => {
    for (const id of ['owner-rajesh', 'mgr-1', 'tenant-demo']) {
      let d = buildSeedStore();
      let r = ops.updateProfile(d, id, { avatarRef: `avatar:${id}:1` }); assert.equal(r.ok, true); if (r.ok) d = r.data;
      assert.equal(d.accounts.find((a) => a.id === id)!.avatarRef, `avatar:${id}:1`);
      r = ops.updateProfile(d, id, { avatarRef: `avatar:${id}:2` }); assert.equal(r.ok, true); if (r.ok) d = r.data;
      assert.equal(d.accounts.find((a) => a.id === id)!.avatarRef, `avatar:${id}:2`);
      r = ops.updateProfile(d, id, { avatarRef: null }); assert.equal(r.ok, true); if (r.ok) d = r.data;
      assert.equal(d.accounts.find((a) => a.id === id)!.avatarRef, undefined);
    }
  });
  test('cannot set a photo key of another account, nor change email or role', () => {
    const d = buildSeedStore();
    assert.equal(ops.updateProfile(d, 'mgr-1', { avatarRef: 'avatar:owner-rajesh:1' }).ok, false);
    assert.equal(ops.updateProfile(d, 'mgr-1', { avatarRef: 'file-123' }).ok, false);
    assert.equal(ops.updateProfile(d, 'mgr-1', { email: 'x@y.com', role: 'owner' } as never).ok, false);
    assert.equal(ops.updateProfile(d, null, { name: 'Nobody' }).ok, false);
  });
  test('validates name and phone', () => {
    const d = buildSeedStore();
    assert.equal(ops.updateProfile(d, 'mgr-1', { name: 'A' }).ok, false);
    assert.equal(ops.updateProfile(d, 'mgr-1', { phone: '12' }).ok, false);
    const r = ops.updateProfile(d, 'mgr-1', { name: '  Asha   Verma ', phone: '+91 90000 11111' });
    assert.equal(r.ok, true); if (r.ok) assert.equal(r.data.accounts.find((a) => a.id === 'mgr-1')!.name, 'Asha Verma');
  });
  test('the photo key reaches the people they talk to through contacts', () => {
    let d = buildSeedStore();
    const r = ops.updateProfile(d, 'owner-rajesh', { avatarRef: 'avatar:owner-rajesh:9' }); if (r.ok) d = r.data;
    const c = ops.startConversation(d, 'owner-rajesh', { propertyId: 'prop-1', otherAccountId: 'tenant-demo' }); if (c.ok) d = c.data;
    const contact = viewFor(d, 'tenant-demo').contacts.find((x) => x.accountId === 'owner-rajesh');
    assert.equal(contact?.avatarRef, 'avatar:owner-rajesh:9');
  });
});
