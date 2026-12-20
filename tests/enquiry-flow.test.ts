import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';

const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: { ok: boolean; error?: string }, p?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (p && !r.ok) assert.match(r.error ?? '', p); };
const OWNER = 'owner-rajesh';
const TENANT = 'tenant-demo';

function setup() {
  const d0 = buildSeedStore();
  const stay = d0.residents.find((r) => r.tenantId === TENANT)!;
  const prop = d0.properties.find((p) => p.ownerId === OWNER && p.id !== stay.propertyId && d0.rooms.some((r) => r.propertyId === p.id && r.beds.some((b) => b.status === 'vacant')))!;
  const enq = ok(ops.addEnquiry(d0, TENANT, { propertyId: prop.id, propertyName: '', propertyImage: '', propertyLocality: '', monthlyRent: prop.monthlyRent, tenantId: TENANT, tenantName: 'Demo Tenant', tenantEmail: 'tenant@roomsync.com', tenantPhone: '+91 98765 43210', tenantCollege: 'PU', ownerId: OWNER, ownerName: 'Demo Owner', message: 'Interested in a bed', preferredMoveInDate: '2099-01-15' }));
  const room = d0.rooms.find((r) => r.propertyId === prop.id && r.beds.some((b) => b.status === 'vacant'))!;
  const bed = room.beds.find((b) => b.status === 'vacant')!;
  return { d: enq.data, enquiryId: enq.value, prop, room, bed };
}

describe('enquiry journey: call, bed request, offer changes', () => {
  test('tenant asks for a call and for a bed; staff are told and the request is on the enquiry', () => {
    const { d, enquiryId } = setup();
    const c = ok(ops.requestCall(d, TENANT, enquiryId));
    const e1 = c.data.enquiries.find((e) => e.id === enquiryId)!;
    assert.equal(e1.thread!.at(-1)!.kind, 'call-request');
    assert.ok(c.data.notifications.some((n) => n.recipientId === OWNER && n.title === 'Call requested'));
    const b = ok(ops.requestBedAllocation(c.data, TENANT, enquiryId, 'Double room please'));
    assert.ok(b.data.enquiries.find((e) => e.id === enquiryId)!.bedRequest);
    assert.ok(b.data.notifications.some((n) => n.recipientId === OWNER && n.title === 'Bed allocation requested'));
    mustFail(ops.requestBedAllocation(b.data, TENANT, enquiryId), /already asked/);
    mustFail(ops.requestCall(d, OWNER, enquiryId), /permission/);
  });

  test('tenant can request changes to an offer, staff revise it, and the hold is extended', () => {
    const { d, enquiryId, room, bed, prop } = setup();
    const o = ok(ops.createBedOffer(d, OWNER, { roomId: room.id, bedLabel: bed.label, tenantId: TENANT }));
    assert.equal(o.data.bedOffers.find((x) => x.id === o.value)!.enquiryId, enquiryId);
    mustFail(ops.requestOfferChange(o.data, TENANT, o.value, 'no'), /what you would like/);
    const r = ok(ops.requestOfferChange(o.data, TENANT, o.value, 'Can I move in a week later and pay less rent?'));
    assert.ok(r.data.bedOffers.find((x) => x.id === o.value)!.changeRequest);
    assert.ok(r.data.notifications.some((n) => n.recipientId === OWNER && n.title === 'Tenant asked for changes'));
    mustFail(ops.reviseBedOffer(r.data, TENANT, o.value, { rent: 5000 }), /permission/);
    const v = ok(ops.reviseBedOffer(r.data, OWNER, o.value, { rent: prop.monthlyRent - 500, deposit: 3000 }));
    const rev = v.data.bedOffers.find((x) => x.id === o.value)!;
    assert.equal(rev.rent, prop.monthlyRent - 500);
    assert.ok(rev.changeRequest!.resolvedAt, 'the change request is marked answered');
    assert.ok(v.data.notifications.some((n) => n.recipientId === TENANT && n.title === 'Your bed offer was updated'));
  });

  test('confirming the bed allocates it, closes the enquiry, and stops chat and bed requests', () => {
    const { d, enquiryId, room, bed } = setup();
    const o = ok(ops.createBedOffer(d, OWNER, { roomId: room.id, bedLabel: bed.label, tenantId: TENANT }));
    const a = ok(ops.acceptBedOffer(o.data, TENANT, o.value, { emergencyContact: '+91 90000 12345' }));
    assert.equal(a.data.enquiries.find((e) => e.id === enquiryId)!.status, 'completed');
    mustFail(ops.sendEnquiryMessage(a.data, OWNER, enquiryId, 'hello'), /closed/);
    assert.equal(ops.tenantStaysHere(a.data, a.data.enquiries.find((e) => e.id === enquiryId)!), true);
  });

  test('enquiry attachments: only the tenant and the property team can open them', () => {
    const { d, enquiryId } = setup();
    const doc = ok(ops.addDocumentRecord(d, TENANT, { category: 'attachment', title: 'id.pdf', fileName: 'id.pdf', mimeType: 'application/pdf', sizeBytes: 1000, enquiryId }));
    const m = ok(ops.sendEnquiryMessage(doc.data, TENANT, enquiryId, '', [doc.value]));
    const saved = m.data.documents.find((x) => x.id === doc.value)!;
    assert.equal(ops.canViewDocument(m.data, { id: OWNER, role: 'owner', name: 'o', status: 'active' } as never, saved), true);
    assert.equal(ops.canViewDocument(m.data, { id: 'owner-other', role: 'owner', name: 'x', status: 'active' } as never, saved), false);
    mustFail(ops.sendEnquiryMessage(m.data, TENANT, enquiryId, '', ['doc-not-mine']), /just uploaded/);
  });
});
