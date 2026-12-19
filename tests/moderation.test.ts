import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { migrateStore } from '@/lib/migrate';
import { adminMetrics, filterReports, NO_FILTERS, recentActivity, reporterRef, REPORT_CATEGORIES } from '@/lib/moderation';
import { activeStayOf } from '@/lib/resident';
import { resolveHref } from '@/lib/ops/routes';

const ADMIN = 'admin-1', TENANT = 'tenant-demo';
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: ops.OpResult<unknown>, pattern?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (pattern && !r.ok) assert.match(r.error, pattern); };
const PID = 'prop-2'; // a listing that tenant-demo does not live in

const evidenceDoc = (d: StoreData) => ok(ops.addDocumentRecord(d, TENANT, { category: 'evidence', title: 'Evidence: Misleading photos', fileName: 'street.jpg', mimeType: 'image/jpeg', sizeBytes: 4000, propertyId: PID, fileRef: 'file-ev-1' }));

describe('report -> suspend -> hidden from tenants, visible to owner -> restore (the stage test)', () => {
  test('a resident reports a listing, the admin suspends it, tenants lose it, the owner keeps it with its status, restore brings it back', () => {
    const d0 = buildSeedStore();
    const owner = d0.properties.find((p) => p.id === PID)!.ownerId;
    const before = d0.properties.length;
    assert.ok(activeStayOf(TENANT, viewFor(d0, TENANT)), 'tenant-demo is a resident');
    assert.ok(viewFor(d0, TENANT).properties.some((p) => p.id === PID), 'listed before');

    // 1. The report: reason, description, evidence file, date.
    const ev = evidenceDoc(d0);
    const rep = ok(ops.submitListingReport(ev.data, TENANT, { propertyId: PID, category: REPORT_CATEGORIES[0], description: 'The photos do not match the building on the street.', evidenceDocumentIds: [ev.value] }));
    const created = rep.data.listingReports.find((r) => r.id === rep.value)!;
    assert.equal(created.status, 'pending'); assert.equal(created.category, REPORT_CATEGORIES[0]); assert.deepEqual(created.evidenceDocumentIds, [ev.value]);
    assert.match(created.createdAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.ok(rep.data.notifications.some((n) => n.recipientId === ADMIN && n.type === 'moderation' && n.href === `/admin/reports/${rep.value}`));
    mustFail(ops.submitListingReport(rep.data, TENANT, { propertyId: PID, category: 'Other', description: 'Second open report for the same listing' }), /already/);
    mustFail(ops.submitListingReport(rep.data, owner, { propertyId: PID, category: 'Other', description: 'Owners cannot report' }));
    mustFail(ops.submitListingReport(ev.data, TENANT, { propertyId: PID, category: 'Other', description: 'Evidence must be mine', evidenceDocumentIds: ['doc-not-mine'] }), /Evidence/);

    // 2. Reporter protection and who sees what.
    const av = viewFor(rep.data, ADMIN).listingReports.find((r) => r.id === rep.value)!;
    assert.equal(av.reporterRef, reporterRef(TENANT)); assert.match(av.reporterRef!, /^REP-[0-9A-Z]{5}$/); assert.ok(!av.reporterRef!.includes(TENANT));
    const ov = viewFor(rep.data, owner).listingReports.find((r) => r.id === rep.value)!;
    assert.equal(ov.reporterId, 'hidden'); assert.equal(ov.reporterRef, undefined);
    assert.ok(viewFor(rep.data, ADMIN).documents.some((x) => x.id === ev.value), 'admin can open the evidence');
    assert.ok(!viewFor(rep.data, owner).documents.some((x) => x.id === ev.value), 'the owner cannot');
    assert.ok(!viewFor(rep.data, 'mgr-1').documents.some((x) => x.id === ev.value));

    // 3. Admin actions each need a reason, and nothing changes without admin rights.
    mustFail(ops.moderateListing(rep.data, TENANT, { propertyId: PID, reportId: rep.value, action: 'suspend', reason: 'I want it gone' }));
    mustFail(ops.moderateListing(rep.data, owner, { propertyId: PID, reportId: rep.value, action: 'suspend', reason: 'Owner cannot' }));
    for (const action of ['request-info', 'close', 'suspend', 'remove'] as const) mustFail(ops.moderateListing(rep.data, ADMIN, { propertyId: PID, reportId: rep.value, action, reason: '  ' }), /reason/);
    const reviewing = ok(ops.moderateListing(rep.data, ADMIN, { propertyId: PID, reportId: rep.value, action: 'review', reason: 'Checking the photos against street imagery' })).data;
    assert.equal(reviewing.listingReports.find((r) => r.id === rep.value)!.status, 'under-review');
    const asked = ok(ops.moderateListing(reviewing, ADMIN, { propertyId: PID, reportId: rep.value, action: 'request-info', reason: 'Which room photo is wrong?' })).data;
    assert.equal(asked.listingReports.find((r) => r.id === rep.value)!.status, 'info-requested');
    assert.ok(asked.notifications.some((n) => n.recipientId === TENANT && /more information/i.test(n.title) && n.href === '/tenant/reports'));
    const replied = ok(ops.respondToReport(asked, TENANT, rep.value, 'The second photo of room 4.')).data;
    assert.equal(replied.listingReports.find((r) => r.id === rep.value)!.status, 'under-review');
    assert.deepEqual(replied.listingReports.find((r) => r.id === rep.value)!.thread!.map((m) => m.from), ['admin', 'reporter']);
    mustFail(ops.respondToReport(replied, owner, rep.value, 'not mine'));

    // 4. Suspend.
    const s = ok(ops.moderateListing(replied, ADMIN, { propertyId: PID, reportId: rep.value, action: 'suspend', reason: 'Photos are misleading' })).data;
    const sp = s.properties.find((p) => p.id === PID)!;
    assert.equal(sp.listingStatus, 'suspended'); assert.equal(sp.statusReason, 'Photos are misleading'); assert.equal(sp.statusBy, 'admin'); assert.ok(sp.statusAt);
    assert.equal(s.listingReports.find((r) => r.id === rep.value)!.status, 'actioned');
    assert.equal(s.properties.length, before, 'nothing is hard-deleted');
    // Hidden from every kind of tenant and from the public.
    assert.ok(!viewFor(s, TENANT).properties.some((p) => p.id === PID), 'hidden from tenants');
    assert.ok(!viewFor(s, null).properties.some((p) => p.id === PID), 'hidden from the public');
    mustFail(ops.addEnquiry(s, TENANT, { propertyId: PID, propertyName: '', propertyImage: '', propertyLocality: '', monthlyRent: 7000, tenantId: TENANT, tenantName: 'Demo Tenant', tenantEmail: 't@x.test', tenantPhone: '+91 98765 43210', tenantCollege: 'PU', ownerId: owner, ownerName: 'O', message: 'Hello there', preferredMoveInDate: '2027-02-01' }), /not available/);
    // Visible to the owner with its status and the reason.
    const ownerView = viewFor(s, owner);
    assert.equal(ownerView.properties.find((p) => p.id === PID)!.listingStatus, 'suspended');
    const notice = ownerView.listingNotices.find((n) => n.propertyId === PID)!;
    assert.equal(notice.status, 'suspended'); assert.equal(notice.reason, 'Photos are misleading'); assert.equal(notice.by, 'admin');
    assert.ok(s.notifications.some((n) => n.recipientId === owner && /suspended/i.test(n.title)));
    assert.ok(viewFor(s, 'tenant-demo').listingNotices.length === 0, 'tenants get no owner notices');
    mustFail(ops.moderateListing(s, ADMIN, { propertyId: PID, action: 'suspend', reason: 'Again please' }), /active/);

    // 5. Restore.
    mustFail(ops.moderateListing(s, ADMIN, { propertyId: PID, action: 'restore', reason: '' }), /reason/);
    const r = ok(ops.moderateListing(s, ADMIN, { propertyId: PID, action: 'restore', reason: 'Owner replaced the photos' })).data;
    const rp = r.properties.find((p) => p.id === PID)!;
    assert.equal(rp.listingStatus, 'active'); assert.equal(rp.statusReason, undefined); assert.equal(rp.statusBy, undefined);
    assert.ok(viewFor(r, TENANT).properties.some((p) => p.id === PID), 'back in discovery');
    assert.equal(viewFor(r, owner).listingNotices.length, 0);
    // The audit trail has every step with admin, time and note.
    const trail = r.moderationActions.filter((m) => m.propertyId === PID).map((m) => m.action).reverse();
    assert.deepEqual(trail, ['review', 'request-info', 'suspend', 'restore']);
    assert.ok(r.moderationActions.filter((m) => m.propertyId === PID).every((m) => m.adminId === ADMIN && m.at && m.reason.length >= 5));
  });

  test('removal is justified, visible to the owner, never deletes data, and can be undone', () => {
    const d0 = buildSeedStore();
    const owner = d0.properties.find((p) => p.id === PID)!.ownerId;
    const rep = ok(ops.submitListingReport(d0, TENANT, { propertyId: PID, category: 'Fake or duplicate listing', description: 'This listing looks like a copy of another one.' }));
    mustFail(ops.moderateListing(rep.data, ADMIN, { propertyId: PID, reportId: rep.value, action: 'remove', reason: 'no' }), /reason/);
    const removed = ok(ops.moderateListing(rep.data, ADMIN, { propertyId: PID, reportId: rep.value, action: 'remove', reason: 'Confirmed duplicate of another listing' })).data;
    assert.equal(removed.properties.length, d0.properties.length); assert.equal(removed.rooms.length, d0.rooms.length);
    assert.equal(removed.residents.length, d0.residents.length, 'residents untouched');
    assert.ok(!viewFor(removed, TENANT).properties.some((p) => p.id === PID));
    const n = viewFor(removed, owner).listingNotices.find((x) => x.propertyId === PID)!;
    assert.equal(n.status, 'removed'); assert.equal(n.reason, 'Confirmed duplicate of another listing');
    mustFail(ops.moderateListing(removed, ADMIN, { propertyId: PID, action: 'remove', reason: 'Remove again' }), /already/);
    mustFail(ops.moderateListing(removed, ADMIN, { propertyId: PID, reportId: rep.value, action: 'close', reason: 'Close after removal' }), /resolved/);
    const back = ok(ops.moderateListing(removed, ADMIN, { propertyId: PID, action: 'restore', reason: 'Owner proved ownership' })).data;
    assert.equal(back.properties.find((p) => p.id === PID)!.listingStatus, 'active');
    assert.ok(viewFor(back, TENANT).properties.some((p) => p.id === PID));
  });

  test('a resident keeps their own home when its listing is suspended, but it stays out of discovery', () => {
    const d0 = buildSeedStore();
    const me = d0.residents.find((r) => r.tenantId === TENANT)!;
    const s = ok(ops.moderateListing(d0, ADMIN, { propertyId: me.propertyId, action: 'suspend', reason: 'Safety inspection pending' })).data;
    const v = viewFor(s, TENANT);
    assert.ok(!v.properties.some((p) => p.id === me.propertyId), 'not in discovery');
    assert.ok(v.stayProperties.some((p) => p.id === me.propertyId && p.ownerPhone === ''), 'but their home is still available to My PG, without the private phone');
    assert.ok(activeStayOf(TENANT, { ...v, properties: [...v.properties, ...v.stayProperties] }), 'the stay is still real and shown');
    assert.deepEqual(viewFor(s, 'admin-1').stayProperties, []);
  });
});

describe('admin queue, overview and user audit', () => {
  test('the queue filters by search text, status, reason and date', () => {
    let d = buildSeedStore();
    const a = ok(ops.submitListingReport(d, TENANT, { propertyId: 'prop-2', category: 'Incorrect rent or fees', description: 'Rent charged is higher than listed here.' })); d = a.data;
    const v = viewFor(d, ADMIN);
    const day = (iso: string) => iso.slice(0, 10);
    const all = filterReports(v.listingReports, v.properties, NO_FILTERS);
    assert.equal(all.length, d.listingReports.length);
    assert.ok(all.every((r, i) => i === 0 || all[i - 1].createdAt >= r.createdAt), 'newest first');
    assert.equal(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, status: 'closed' }).every((r) => r.status === 'closed'), true);
    assert.deepEqual(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, status: 'open' }).map((r) => r.status).filter((s) => s === 'closed' || s === 'actioned'), []);
    assert.deepEqual(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, category: 'Incorrect rent or fees' }).map((r) => r.id).sort(), v.listingReports.filter((r) => r.category === 'Incorrect rent or fees').map((r) => r.id).sort());
    const mine = v.listingReports.find((r) => r.id === a.value)!;
    assert.deepEqual(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, from: day(mine.createdAt), to: day(mine.createdAt) }).map((r) => r.id).includes(a.value), true);
    assert.equal(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, from: '2999-01-01' }).length, 0);
    assert.equal(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, to: '2000-01-01' }).length, 0);
    const prop = v.properties.find((p) => p.id === 'prop-2')!;
    assert.ok(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, q: prop.name.slice(0, 6).toUpperCase() }).some((r) => r.id === a.value), 'search is case-insensitive and matches the property');
    assert.ok(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, q: mine.reporterRef! }).some((r) => r.id === a.value), 'search by protected reference');
    assert.equal(filterReports(v.listingReports, v.properties, { ...NO_FILTERS, q: TENANT }).length, 0, 'the account id is not searchable');
  });

  test('overview numbers are counted from real records', () => {
    let d = buildSeedStore();
    d = ok(ops.moderateListing(d, ADMIN, { propertyId: 'prop-2', action: 'suspend', reason: 'Under investigation' })).data;
    d = ok(ops.moderateListing(d, ADMIN, { propertyId: 'prop-3', action: 'remove', reason: 'Fake listing confirmed' })).data;
    d = ok(ops.toggleSuspend(d, ADMIN, TENANT, 'Repeated abuse of reports')).data;
    const v = viewFor(d, ADMIN);
    const m = adminMetrics(v);
    const live = d.accounts.filter((a) => a.status !== 'archived');
    assert.equal(m.accounts.total, live.length);
    assert.equal(m.usersByRole.tenant + m.usersByRole.owner + m.usersByRole.manager + m.usersByRole.admin, live.length);
    assert.equal(m.accounts.active, d.accounts.filter((a) => a.status === 'active').length);
    assert.equal(m.accounts.suspended, 1);
    assert.equal(m.listings.total, d.properties.length);
    assert.equal(m.listings.suspended, 1); assert.equal(m.listings.removed, 1);
    assert.equal(m.listings.approved, d.properties.filter((p) => (p.listingStatus ?? 'active') === 'active' && p.verified).length);
    assert.equal(m.listings.approved + m.listings.awaitingApproval + m.listings.suspended + m.listings.removed, m.listings.total);
    assert.equal(m.reports.pending, d.listingReports.filter((r) => r.status === 'pending').length);
    const act = recentActivity(v);
    assert.ok(act.length > 0 && act.length <= 8); assert.ok(act.every((x, i) => i === 0 || act[i - 1].at >= x.at));
    assert.ok(act.some((x) => /Removed the listing/.test(x.text)) && act.some((x) => /Suspended account/.test(x.text)));
    // Only the admin sees this.
    assert.equal(viewFor(d, 'owner-rajesh').accountActions.length, 0);
  });

  test('account suspend and remove keep an audit history with admin, time and reason; passwords never leave the store', () => {
    let d = buildSeedStore();
    d = ok(ops.toggleSuspend(d, ADMIN, 'mgr-1', 'Left the company')).data;
    d = ok(ops.toggleSuspend(d, ADMIN, 'mgr-1', 'Returned, verified again')).data;
    d = ok(ops.removeAccount(d, ADMIN, 'mgr-2', 'Duplicate account')).data;
    const hist = d.accountActions.filter((a) => a.accountId === 'mgr-1').map((a) => a.action).reverse();
    assert.deepEqual(hist, ['suspend', 'reactivate']);
    assert.ok(d.accountActions.every((a) => a.actorId && a.at && a.reason && a.actorRole));
    assert.equal(d.accountActions.find((a) => a.accountId === 'mgr-2')!.reason, 'Duplicate account');
    // Legacy callers without a reason still work and are recorded honestly.
    const legacy = ok(ops.toggleSuspend(d, ADMIN, 'mgr-1')).data;
    assert.equal(legacy.accountActions[0].reason, 'No reason recorded');
    mustFail(ops.toggleSuspend(d, ADMIN, 'mgr-1', 'x'.repeat(501)), /500/);
    const av = viewFor(d, ADMIN);
    assert.ok(av.accounts.some((a) => a.id === 'mgr-2' && a.status === 'archived'), 'removed accounts stay visible to the admin for history');
    assert.ok(!viewFor(d, 'owner-rajesh').accounts.some((a) => a.id === 'mgr-2'), 'but not to others');
    assert.ok(av.accounts.every((a) => !('password' in a)), 'no passwords');
    assert.ok(av.documents.every((x) => x.category === 'evidence'), 'no private documents');
    assert.equal(viewFor(d, 'owner-rajesh').accountActions.length, 0);
  });

  test('old saved data without the new collections loads, and moderation links route correctly', () => {
    const seed = JSON.parse(JSON.stringify(buildSeedStore())) as Record<string, unknown>;
    delete seed.accountActions;
    const m = migrateStore(seed);
    assert.ok(Array.isArray(m.accountActions));
    assert.equal(resolveHref('admin', { type: 'moderation', refType: 'listing-report', refId: 'rep-1' }), '/admin/reports/rep-1');
    assert.equal(resolveHref('tenant', { type: 'moderation', refType: 'listing-report', refId: 'rep-1' }), '/tenant/reports');
  });
});
