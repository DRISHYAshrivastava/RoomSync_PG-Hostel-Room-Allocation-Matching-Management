import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { validateFile, maskFromLast4, detectMime } from '@/lib/fileStore';

const OWNER = 'owner-rajesh', OTHER_OWNER = 'owner-manpreet', MGR1 = 'mgr-1', MGR2 = 'mgr-2', TENANT = 'tenant-demo';
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: ops.OpResult<unknown>, p?: RegExp) => { assert.equal(r.ok, false); if (p && !r.ok) assert.match(r.error, p); };

describe('file validation (client side)', () => {
  test('accepts PDF, JPG, PNG and rejects other types, empty and oversize files', () => {
    assert.equal(validateFile({ name: 'a.pdf', type: 'application/pdf', size: 1000 }), null);
    assert.equal(validateFile({ name: 'a.jpg', type: 'image/jpeg', size: 1000 }), null);
    assert.equal(validateFile({ name: 'a.png', type: '', size: 1000 }), null); // type inferred from the extension
    assert.match(validateFile({ name: 'a.exe', type: 'application/x-msdownload', size: 1000 })!, /PDF, JPG and PNG/);
    assert.match(validateFile({ name: 'a.pdf', type: 'application/pdf', size: 6 * 1024 * 1024 })!, /limit/);
    assert.match(validateFile({ name: 'a.pdf', type: 'application/pdf', size: 0 })!, /empty/);
    assert.match(validateFile(null)!, /Choose a file/);
    assert.equal(detectMime({ name: 'x.JPEG', type: '' }), 'image/jpeg');
  });
  test('ID numbers are masked to the last four digits only', () => {
    assert.equal(maskFromLast4('4821'), 'XXXX XXXX 4821');
    assert.equal(maskFromLast4('123456789012'), undefined);
    assert.equal(maskFromLast4('12'), undefined);
  });
});

describe('document flow across roles', () => {
  test('resident uploads, manager verifies, owner uploads agreement, resident sees it, other owner sees nothing', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    // resident uploads an ID with a file reference (bytes would be in IndexedDB)
    const up = ok(ops.addDocumentRecord(d0, TENANT, { category: 'id-proof', title: 'Passport copy', fileName: 'p.pdf', mimeType: 'application/pdf', sizeBytes: 2000, residentId: me.id, fileRef: 'file-test1', maskedId: 'XXXX XXXX 9999' }));
    const stored = up.data.documents.find((x) => x.id === up.value)!;
    assert.equal(stored.verification, 'pending');
    assert.equal(stored.fileRef, 'file-test1');
    assert.ok(!JSON.stringify(stored).includes('base64'));
    // assigned manager verifies; unassigned manager cannot
    mustFail(ops.verifyDocument(up.data, MGR2, up.value, 'verified'));
    const v = ok(ops.verifyDocument(up.data, MGR1, up.value, 'verified'));
    assert.equal(v.data.documents.find((x) => x.id === up.value)!.verification, 'verified');
    // owner uploads an agreement for this resident
    const ag = ok(ops.addDocumentRecord(v.data, OWNER, { category: 'agreement', title: 'Rental agreement 2027', fileName: 'agr.pdf', mimeType: 'application/pdf', sizeBytes: 5000, residentId: me.id, fileRef: 'file-test2' }));
    assert.ok(viewFor(ag.data, TENANT).documents.some((x) => x.id === ag.value), 'resident sees the agreement in the vault');
    assert.ok(viewFor(ag.data, MGR1).documents.some((x) => x.id === ag.value));
    // another owner, an unassigned manager and the admin see none of these
    for (const who of [OTHER_OWNER, MGR2, 'admin-1']) {
      const seen = viewFor(ag.data, who).documents.filter((x) => x.residentId === me.id);
      assert.equal(seen.length, 0, `${who} must not see this resident's documents`);
    }
    // another owner cannot add or verify documents either
    mustFail(ops.addDocumentRecord(ag.data, OTHER_OWNER, { category: 'agreement', title: 'x', fileName: 'x.pdf', mimeType: 'application/pdf', sizeBytes: 10, residentId: me.id }));
    mustFail(ops.verifyDocument(ag.data, OTHER_OWNER, up.value, 'rejected', 'no'));
  });

  test('correction request needs a note and reaches the resident', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    const up = ok(ops.addDocumentRecord(d0, TENANT, { category: 'supporting', title: 'Blurry scan', fileName: 'b.png', mimeType: 'image/png', sizeBytes: 3000, residentId: me.id }));
    mustFail(ops.verifyDocument(up.data, MGR1, up.value, 'correction-requested', ''), /note/);
    const c = ok(ops.verifyDocument(up.data, MGR1, up.value, 'correction-requested', 'Please upload a clearer photo'));
    const seen = viewFor(c.data, TENANT).documents.find((x) => x.id === up.value)!;
    assert.equal(seen.verification, 'correction-requested');
    assert.match(seen.verificationNote!, /clearer/);
  });

  test('documents are kept and stay viewable after checkout; the resident cannot upload to a closed stay', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    const before = viewFor(d0, TENANT).documents.filter((x) => x.residentId === me.id).length;
    assert.ok(before > 0, 'demo documents are seeded');
    const out = ok(ops.checkOutResident(d0, MGR1, me.id, { actualDate: '2026-12-20' }));
    const after = viewFor(out.data, TENANT).documents.filter((x) => x.residentId === me.id).length;
    assert.equal(after, before);
    assert.equal(viewFor(out.data, OWNER).documents.filter((x) => x.residentId === me.id).length, before);
    assert.ok(viewFor(out.data, TENANT).allResidents.some((r) => r.id === me.id), 'closed stay is still in history');
    mustFail(ops.addDocumentRecord(out.data, TENANT, { category: 'id-proof', title: 'late', fileName: 'l.pdf', mimeType: 'application/pdf', sizeBytes: 10, residentId: me.id }), /closed/);
    // staff can still add an agreement or receipt to the closed record
    ok(ops.addDocumentRecord(out.data, OWNER, { category: 'receipt', title: 'Deposit refund receipt', fileName: 'r.pdf', mimeType: 'application/pdf', sizeBytes: 10, residentId: me.id }));
  });
});
