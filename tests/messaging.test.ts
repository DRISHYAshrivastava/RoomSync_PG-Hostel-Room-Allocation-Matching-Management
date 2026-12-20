import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { StoreData } from '@/types';
import { buildSeedStore } from '@/data/seedStore';
import * as ops from '@/lib/storeOps';
import { viewFor } from '@/lib/selectors';
import { summarizeConversations, searchConversations, totalUnread, unreadCount } from '@/lib/messaging';
import { dialable, telHref, unmaskPhone, isMaskedPhone } from '@/lib/phone';
import { ROLE_BASE, notificationHref, resolveHref } from '@/lib/ops/routes';
import { migrateStore } from '@/lib/migrate';

const OWNER = 'owner-rajesh', OTHER_OWNER = 'owner-manpreet', MGR1 = 'mgr-1', MGR2 = 'mgr-2', TENANT = 'tenant-demo', ADMIN = 'admin-1';
const ok = <T,>(r: ops.OpResult<T>): { data: StoreData; value: T } => { assert.equal(r.ok, true, r.ok ? '' : r.error); return r as { data: StoreData; value: T; ok: true }; };
const mustFail = (r: ops.OpResult<unknown>, p?: RegExp) => { assert.equal(r.ok, false, 'expected the operation to be refused'); if (p && !r.ok) assert.match(r.error, p); };
const unread = (d: StoreData, who: string, convId: string) => { const v = viewFor(d, who); return unreadCount(v.messages, convId, who); };

describe('Prompt 3 scenario: owner sends, resident replies, unread counts, outsider is blocked', () => {
  test('both sides see the same messages and unread counts move correctly', () => {
    let d = buildSeedStore();
    const conv = ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT }));
    d = conv.data; const cid = conv.value;
    assert.equal(d.conversations.find((c) => c.id === cid)!.kind, 'owner-resident');

    // The seeded thread ends with an owner message the resident has not opened yet.
    const tenantUnreadBefore = unread(d, TENANT, cid);
    const sent = ok(ops.sendMessage(d, OWNER, cid, { body: 'Please upload your latest ID copy.' }));
    d = sent.data;
    assert.equal(unread(d, TENANT, cid), tenantUnreadBefore + 1, 'resident unread goes up by one');
    assert.equal(unread(d, OWNER, cid), 0, 'the sender never has an unread for their own message');
    // One shared Message record, visible identically to both participants.
    const ownerMsgs = viewFor(d, OWNER).messages.filter((m) => m.conversationId === cid).map((m) => m.id);
    const tenantMsgs = viewFor(d, TENANT).messages.filter((m) => m.conversationId === cid).map((m) => m.id);
    assert.deepEqual(ownerMsgs, tenantMsgs);

    d = ok(ops.markConversationRead(d, TENANT, cid)).data;
    assert.equal(unread(d, TENANT, cid), 0);

    const reply = ok(ops.sendMessage(d, TENANT, cid, { body: 'Uploaded just now, thank you.', replyToId: sent.value }));
    d = reply.data;
    assert.equal(d.messages.find((m) => m.id === reply.value)!.replyToId, sent.value);
    assert.equal(unread(d, OWNER, cid), 1, 'owner now has one unread reply');
    assert.equal(unread(d, TENANT, cid), 0);
    d = ok(ops.markConversationRead(d, OWNER, cid)).data;
    assert.equal(unread(d, OWNER, cid), 0);
  });

  test('a manager of another property cannot open, read or write the conversation', () => {
    const d = buildSeedStore();
    const cid = ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT })).value;
    const sent = ok(ops.sendMessage(d, OWNER, cid, { body: 'Private note for this resident only.' })).data;
    for (const outsider of [MGR2, 'mgr-3', OTHER_OWNER, ADMIN]) {
      const v = viewFor(sent, outsider);
      assert.ok(!v.conversations.some((c) => c.id === cid), `${outsider} must not list it`);
      assert.ok(!v.messages.some((m) => m.conversationId === cid), `${outsider} must not receive its messages`);
      if (outsider !== ADMIN) {
        mustFail(ops.sendMessage(sent, outsider, cid, { body: 'hello' }), /not part/);
        mustFail(ops.markConversationRead(sent, outsider, cid), /not part/);
      }
    }
    // Even the manager of the SAME property is not in an owner-resident conversation.
    assert.ok(!viewFor(sent, MGR1).conversations.some((c) => c.id === cid));
    mustFail(ops.sendMessage(sent, MGR1, cid, { body: 'hello' }), /not part/);
    // And a manager of another property cannot start a conversation with this resident.
    mustFail(ops.startConversation(sent, MGR2, { propertyId: 'prop-1', otherAccountId: TENANT }), /cannot start/);
  });
});

describe('attachments', () => {
  const att = (propertyId: string, residentId?: string) => ({ category: 'attachment' as const, title: 'rules.pdf', fileName: 'rules.pdf', mimeType: 'application/pdf', sizeBytes: 2000, propertyId, residentId, fileRef: 'file-x1' });

  test('only the people in the conversation can see a message attachment', () => {
    let d = buildSeedStore();
    const cid = ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT })).value;
    const doc = ok(ops.addDocumentRecord(d, OWNER, att('prop-1')));
    d = doc.data;
    assert.ok(!viewFor(d, TENANT).documents.some((x) => x.id === doc.value), 'not visible before it is sent');
    d = ok(ops.sendMessage(d, OWNER, cid, { body: 'House rules attached', attachmentIds: [doc.value] })).data;
    assert.ok(viewFor(d, TENANT).documents.some((x) => x.id === doc.value), 'recipient can open it once sent');
    assert.ok(viewFor(d, OWNER).documents.some((x) => x.id === doc.value));
    for (const outsider of [MGR1, MGR2, OTHER_OWNER, ADMIN]) assert.ok(!viewFor(d, outsider).documents.some((x) => x.id === doc.value), `${outsider} must not see it`);
    // Attachments never show up in the resident document vault lists.
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    assert.ok(!viewFor(d, MGR1).documents.some((x) => x.residentId === me.id && x.category === 'attachment'));
  });

  test('a resident can attach their own file, and cannot attach someone else\'s', () => {
    let d = buildSeedStore();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const cid = ok(ops.startConversation(d, TENANT, { propertyId: 'prop-1', otherAccountId: OWNER })).value;
    const mine = ok(ops.addDocumentRecord(d, TENANT, att('prop-1', me.id)));
    d = mine.data;
    d = ok(ops.sendMessage(d, TENANT, cid, { body: '', attachmentIds: [mine.value] })).data; // attachment-only message is valid
    assert.ok(viewFor(d, OWNER).documents.some((x) => x.id === mine.value));
    const ownerDoc = ok(ops.addDocumentRecord(d, OWNER, att('prop-1')));
    mustFail(ops.sendMessage(ownerDoc.data, TENANT, cid, { body: 'stolen', attachmentIds: [ownerDoc.value] }), /files you uploaded/);
    mustFail(ops.sendMessage(d, TENANT, cid, { body: '   ' }), /Write a message/);
  });

  test('attachment type and size rules still apply', () => {
    const d = buildSeedStore();
    mustFail(ops.addDocumentRecord(d, OWNER, { ...att('prop-1'), mimeType: 'application/x-msdownload' }), /PDF, JPG and PNG/);
    mustFail(ops.addDocumentRecord(d, OWNER, { ...att('prop-1'), sizeBytes: 9 * 1024 * 1024 }), /5 MB/);
  });
});

describe('contacts and call buttons', () => {
  test('every demo account has a number a phone can dial', () => {
    const d = buildSeedStore();
    for (const a of d.accounts) assert.ok(dialable(a.phone), `${a.id} phone ${a.phone}`);
    for (const r of d.residents) assert.ok(dialable(r.phone), `${r.id} phone ${r.phone}`);
    assert.equal(telHref('+91 98765 43210'), 'tel:+919876543210');
    assert.equal(telHref('+91 98XXX 21XXX'), null);
    assert.equal(dialable(''), null);
    assert.equal(dialable('12'), null);
  });
  test('saved data with masked placeholder numbers is repaired, real numbers are kept', () => {
    const seed = buildSeedStore();
    const saved = JSON.parse(JSON.stringify(seed));
    saved.accounts.find((a: { id: string }) => a.id === MGR1).phone = '+91 98XXX 21XXX';
    saved.accounts.find((a: { id: string }) => a.id === OWNER).phone = '+91 98140 11223';
    const m = migrateStore(saved);
    assert.ok(!isMaskedPhone(m.accounts.find((a) => a.id === MGR1)!.phone));
    assert.equal(m.accounts.find((a) => a.id === OWNER)!.phone, '+91 98140 11223');
    assert.equal(unmaskPhone('+91 98XXX 21XXX', 'x'), unmaskPhone('+91 98XXX 21XXX', 'x'), 'stable');
  });
  test('a resident can reach their own owner and manager, and nobody else', () => {
    const d = buildSeedStore();
    const names = viewFor(d, TENANT).contacts.map((c) => c.accountId).sort();
    assert.deepEqual(names, [MGR1, OWNER].sort());
    assert.ok(viewFor(d, TENANT).contacts.every((c) => dialable(c.phone)));
    const ownerContacts = viewFor(d, OWNER).contacts.map((c) => c.accountId);
    assert.ok(ownerContacts.includes(TENANT) && ownerContacts.includes(MGR1) && ownerContacts.includes(MGR2));
    assert.ok(!ownerContacts.includes('mgr-3'), 'another owner\'s manager is not a contact');
    const mgrContacts = viewFor(d, MGR1).contacts.map((c) => c.accountId);
    assert.ok(mgrContacts.includes(OWNER) && mgrContacts.includes(TENANT) && !mgrContacts.includes(MGR2));
    assert.deepEqual(viewFor(d, ADMIN).contacts, []);
  });
});

describe('conversation list: property context, last message, unread, search', () => {
  test('summaries carry property, last message, timestamp and unread count', () => {
    const d = buildSeedStore();
    const v = viewFor(d, TENANT);
    const list = summarizeConversations(TENANT, v.conversations, v.messages, v.contacts, v.properties);
    assert.equal(list.length, 2); // owner-resident and manager-resident
    for (const s of list) {
      assert.ok(s.propertyName && s.propertyName !== 'Property');
      assert.ok(s.last, 'has a last message');
      assert.ok(s.last!.createdAt);
      assert.ok(s.otherName && s.otherName !== 'Former contact');
    }
    const mgrConv = list.find((s) => s.conversation.kind === 'manager-resident')!;
    assert.equal(mgrConv.unread, 1, 'seeded manager reply is unread for the resident');
    assert.equal(totalUnread(v.messages, v.conversations, TENANT), list.reduce((n, s) => n + s.unread, 0));
    // sorted newest first
    assert.ok(list[0].last!.createdAt >= list[1].last!.createdAt);
  });
  test('search finds people, properties, message text and attachment names', () => {
    let d = buildSeedStore();
    const cid = ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT })).value;
    const doc = ok(ops.addDocumentRecord(d, OWNER, { category: 'attachment', title: 'Agreement', fileName: 'agreement-final.pdf', mimeType: 'application/pdf', sizeBytes: 1000, propertyId: 'prop-1' }));
    d = ok(ops.sendMessage(doc.data, OWNER, cid, { body: 'Here is the copy', attachmentIds: [doc.value] })).data;
    const v = viewFor(d, OWNER);
    const list = summarizeConversations(OWNER, v.conversations, v.messages, v.contacts, v.properties);
    const find = (q: string) => searchConversations(list, v.messages, v.documents, q).map((h) => h.summary.conversation.id);
    assert.ok(find('demo tenant').includes(cid));
    assert.ok(find('agreement-final').includes(cid));
    assert.ok(find('the copy').includes(cid), 'matches message text');
    assert.deepEqual(find('zzz-nothing'), []);
    assert.equal(find('').length, list.length);
  });
});

describe('notifications', () => {
  const allNotifications = (d: StoreData) => d.notifications;
  test('every notification link opens a page its recipient\'s role may use', () => {
    let d = buildSeedStore();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const cid = ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT })).value;
    d = ok(ops.sendMessage(d, OWNER, cid, { body: 'hello' })).data;
    d = ok(ops.sendMessage(d, TENANT, cid, { body: 'hi' })).data;
    d = ok(ops.addDocumentRecord(d, TENANT, { category: 'supporting', title: 'Letter', fileName: 'l.pdf', mimeType: 'application/pdf', sizeBytes: 100, residentId: me.id })).data;
    d = ok(ops.requestCheckout(d, TENANT, { reason: 'Leaving after exams', proposedDate: '2027-01-30' })).data;
    d = ok(ops.addComplaint(d, TENANT, { propertyId: 'prop-1', propertyName: '', tenantId: TENANT, residentName: '', category: 'Electrical', title: 'Fan noise', description: 'The fan is loud at night', photos: [], priority: 'low' })).data;
    d = ok(ops.updateResident(d, TENANT, me.id, { proof: 'uploaded' })).data;
    for (const n of allNotifications(d)) {
      const role = d.accounts.find((a) => a.id === n.recipientId)!.role;
      assert.ok(n.href && (n.href === ROLE_BASE[role] || n.href.startsWith(ROLE_BASE[role] + '/')), `${n.type} -> ${n.href} for ${role}`);
    }
    // message links carry the conversation id
    const ownerMsg = d.notifications.find((n) => n.recipientId === OWNER && n.type === 'message' && n.refId === cid)!;
    assert.equal(ownerMsg.href, `/owner/messages?c=${cid}`);
    const tenantMsg = d.notifications.find((n) => n.recipientId === TENANT && n.type === 'message' && n.refId === cid)!;
    assert.equal(tenantMsg.href, `/tenant/resident/messages?c=${cid}`);
  });

  test('older saved notifications with a wrong-role link are repaired when shown', () => {
    const d = buildSeedStore();
    const stale = { type: 'checkout' as const, refType: 'checkout', refId: 'co-1', href: '/manager/residents' };
    assert.equal(notificationHref('owner', stale), '/owner/residents');
    assert.equal(notificationHref('manager', stale), '/manager/residents');
    assert.equal(resolveHref('tenant', { type: 'message', refId: 'conv 1' }), '/tenant/resident/messages?c=conv%201');
    for (const n of d.notifications) {
      const role = d.accounts.find((a) => a.id === n.recipientId)!.role;
      assert.ok(notificationHref(role, n).startsWith(ROLE_BASE[role]));
    }
  });

  test('notifications are created for messages, uploads, complaints, visits, checkout and rent', () => {
    let d = buildSeedStore();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const types = (who: string) => new Set(d.notifications.filter((n) => n.recipientId === who).map((n) => n.type));
    const cid = ok(ops.startConversation(d, OWNER, { propertyId: 'prop-1', otherAccountId: TENANT })).value;
    d = ok(ops.sendMessage(d, OWNER, cid, { body: 'ping' })).data;
    assert.ok(types(TENANT).has('message'));
    d = ok(ops.addDocumentRecord(d, TENANT, { category: 'supporting', title: 'Doc', fileName: 'd.pdf', mimeType: 'application/pdf', sizeBytes: 100, residentId: me.id })).data;
    assert.ok(types(MGR1).has('document') && types(OWNER).has('document'));
    const c = d.complaints.find((x) => x.tenantId === TENANT)!;
    d = ok(ops.updateComplaint(d, MGR1, c.id, { status: 'in-progress' }, 'Work started')).data;
    assert.ok(d.notifications.some((n) => n.recipientId === TENANT && n.type === 'complaint' && n.refId === c.id && !n.read));
    const enq = ok(ops.addEnquiry(d, TENANT, { propertyId: 'prop-2', propertyName: '', propertyImage: '', propertyLocality: '', monthlyRent: 7000, tenantId: TENANT, tenantName: 'Demo Tenant', tenantEmail: 'tenant@roomsync.com', tenantPhone: '+91 98765 43210', tenantCollege: 'PU', ownerId: OWNER, ownerName: 'Demo Owner', message: 'Interested in a visit', preferredMoveInDate: '2027-01-15' }));
    d = ok(ops.updateEnquiryStatus(enq.data, OWNER, enq.value, 'visit-scheduled', 'Sat 11:00')).data;
    assert.ok(d.notifications.some((n) => n.recipientId === TENANT && n.type === 'visit' && n.refId === enq.value && n.href === `/tenant/requests/${enq.value}`), 'visit notification reaches the resident and opens the enquiry');
    const co = ok(ops.requestCheckout(d, TENANT, { reason: 'Moving out soon', proposedDate: '2027-02-01' }));
    d = ok(ops.decideCheckout(co.data, MGR1, co.value, 'approved')).data;
    assert.ok(d.notifications.some((n) => n.recipientId === TENANT && n.type === 'checkout' && /approved/i.test(n.title)));
  });

  test('rent updates notify the resident', () => {
    let d = buildSeedStore();
    const me = d.residents.find((r) => r.tenantId === TENANT)!;
    const pay = d.payments.filter((p) => p.residentId === me.id).sort((a, b) => b.period.localeCompare(a.period))[0];
    d = ok(ops.recordPayment(d, MGR1, pay.id, { amount: 1000, note: 'Cash, demo' })).data;
    assert.ok(d.notifications.some((n) => n.recipientId === TENANT && n.type === 'rent' && /demo/i.test(n.body)));
  });

  test('read state is personal: nobody can mark another person\'s notification', () => {
    const d = buildSeedStore();
    const n = d.notifications.find((x) => x.recipientId === TENANT && !x.read)!;
    mustFail(ops.markNotificationRead(d, OWNER, n.id), /could not be found/);
    const own = ok(ops.markNotificationRead(d, TENANT, n.id));
    assert.ok(own.data.notifications.find((x) => x.id === n.id)!.read);
    assert.equal(viewFor(d, OWNER).notifications.some((x) => x.id === n.id), false);
    const all = ok(ops.markAllNotificationsRead(d, TENANT));
    assert.ok(all.value >= 1);
    assert.equal(viewFor(all.data, TENANT).notifications.filter((x) => !x.read).length, 0);
    assert.ok(viewFor(all.data, OWNER).notifications.some((x) => !x.read), 'owner\'s unread is untouched');
  });
});
