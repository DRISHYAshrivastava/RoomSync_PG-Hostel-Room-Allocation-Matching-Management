import type { StoreData, DocumentRecord, DocumentCategory, DocumentVerification, Conversation, ConversationKind, Message, Resident } from '@/types';
import { newId } from '../ids';
import { operatesProperty, ownsProperty, managesProperty, propertyDenial, findProperty, propertyStaffIds, ERR, type Actor, actorFor } from '../permissions';
import { fail, nowIso, isLiveResident, type OpResult } from '../storeCore';
import { done, guard, isFail, notify, idsOf } from './helpers';

/* ------------------------- documents (metadata only) ------------------------- */

export const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export interface DocumentInput {
  category: DocumentCategory; title: string; fileName: string; mimeType: string; sizeBytes: number;
  residentId?: string; propertyId?: string; fileRef?: string; maskedId?: string; demo?: boolean;
  /** An attachment sent in an enquiry chat. The tenant of that enquiry and the property team may open it. */
  enquiryId?: string;
}

/** An ID must arrive already masked: at most the last four digits may be visible. */
export function isMaskedId(v: string): boolean {
  const digits = v.replace(/\D/g, '');
  return digits.length <= 4 && !/\d{5,}/.test(v);
}

/** A message attachment belongs to the conversation it was sent in: its participants may open it, nobody else. */
function attachmentVisibleTo(data: StoreData, actor: Actor, d: DocumentRecord): boolean {
  // Enquiry chat: the enquiry's tenant and the people who run that property.
  const viaEnquiry = data.enquiries.find((e) => (e.thread ?? []).some((m) => (m.attachmentIds ?? []).includes(d.id)));
  if (viaEnquiry) return actor.role === 'tenant' ? viaEnquiry.tenantId === actor.id : operatesProperty(data, actor, viaEnquiry.propertyId, true);
  return data.messages.some((m) => {
    if (!m.attachmentIds.includes(d.id)) return false;
    const c = data.conversations.find((x) => x.id === m.conversationId);
    return !!c && c.participantIds.includes(actor.id) && conversationAllowed(data, c, false);
  });
}

export function canViewDocument(data: StoreData, actor: Actor | null, d: DocumentRecord): boolean {
  if (!actor) return false;
  if (d.uploadedBy === actor.id) return true;
  if (d.category === 'evidence') return actor.role === 'admin';
  if (d.category === 'attachment') return attachmentVisibleTo(data, actor, d);
  if (actor.role === 'tenant') {
    const r = d.residentId ? data.residents.find((x) => x.id === d.residentId) : undefined;
    return !!r && r.tenantId === actor.id;
  }
  if (actor.role === 'owner' || actor.role === 'manager') return !!d.propertyId && operatesProperty(data, actor, d.propertyId, true);
  return false;
}

export function addDocumentRecord(data: StoreData, actorId: string | null, input: DocumentInput): OpResult<string> {
  const actor = guard(data, actorId, ['tenant', 'owner', 'manager']); if (isFail(actor)) return actor;
  if (!input.title.trim() || !input.fileName.trim()) return fail('Add a title and a file name.');
  if (!ALLOWED_MIME.includes(input.mimeType)) return fail('Only PDF, JPG and PNG files are allowed.');
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) return fail('The file looks empty.');
  if (input.sizeBytes > MAX_FILE_BYTES) return fail('Files must be 5 MB or smaller.');
  if (input.maskedId !== undefined && !isMaskedId(input.maskedId)) return fail('ID numbers must be masked. Show at most the last 4 digits.');
  let resident: Resident | undefined;
  let propertyId = input.propertyId;
  const enq = input.enquiryId ? data.enquiries.find((e) => e.id === input.enquiryId) : undefined;
  if (input.enquiryId) {
    if (input.category !== 'attachment') return fail('Only chat attachments belong to an enquiry.');
    if (!enq || (actor.role === 'tenant' ? enq.tenantId !== actor.id : !operatesProperty(data, actor, enq.propertyId, true))) return fail(ERR.notFound);
    propertyId = enq.propertyId;
  }
  if (input.residentId) {
    resident = data.residents.find((r) => r.id === input.residentId);
    if (!resident) return fail(ERR.notFound);
    propertyId = resident.propertyId;
  }
  if (actor.role === 'tenant') {
    if (input.category === 'agreement') return fail('Agreements are uploaded by your owner or manager.');
    if (input.category === 'evidence') {
      const p = propertyId ? findProperty(data, propertyId) : undefined;
      if (!p || input.residentId) return fail('Choose the listing this evidence is about.');
    } else if (enq) {
      /* enquiry attachment: checked above */
    } else {
      if (!resident || resident.tenantId !== actor.id) return fail('You can only upload documents to your own record.');
      if (!isLiveResident(resident)) return fail('Your stay is closed. Contact your owner to add documents.');
    }
  } else {
    if (input.category === 'evidence') return fail(ERR.notAllowed);
    if (!propertyId || !(enq ? operatesProperty(data, actor, propertyId, true) : operatesProperty(data, actor, propertyId))) return fail(propertyDenial(actor));
  }
  const id = newId('doc', idsOf(data.documents));
  const verification: DocumentVerification = actor.role !== 'tenant' && input.category === 'agreement' ? 'verified' : 'pending';
  const doc: DocumentRecord = {
    id, category: input.category, title: input.title.trim(), fileName: input.fileName.trim(), mimeType: input.mimeType, sizeBytes: input.sizeBytes,
    fileRef: input.fileRef, propertyId, residentId: resident?.id, uploadedBy: actor.id, uploadedByRole: actor.role, uploadedAt: nowIso(), verification,
    maskedId: input.maskedId, demo: input.demo,
  };
  let next: StoreData = { ...data, documents: [doc, ...data.documents] };
  if (resident && (input.category === 'id-proof' || input.category === 'agreement')) {
    const flag = input.category === 'id-proof' ? 'idProof' : 'agreement';
    next = { ...next, residents: next.residents.map((r) => (r.id === resident!.id ? { ...r, docs: { ...r.docs, [flag]: true } } : r)) };
  }
  if (input.category !== 'attachment' && input.category !== 'evidence' && propertyId) {
    next = actor.role === 'tenant'
      ? notify(next, propertyStaffIds(next, propertyId), { type: 'document', title: 'Document uploaded', body: `${resident?.name ?? 'A resident'} uploaded ${doc.title}.`, refType: 'document', refId: id, href: resident ? { owner: `/owner/residents/${resident.id}?tab=documents`, manager: `/manager/residents/${resident.id}?tab=documents` } : undefined }, actor.id)
      : notify(next, [resident?.tenantId], { type: 'document', title: 'New document', body: `${doc.title} was added to your documents.`, refType: 'document', refId: id, href: '/tenant/resident/documents' }, actor.id);
  }
  return done(next, id, { title: 'Document saved', message: `${doc.title} was added.`, type: 'success' });
}

export function verifyDocument(data: StoreData, actorId: string | null, docId: string, verification: Exclude<DocumentVerification, 'pending'>, note?: string): OpResult<void> {
  const actor = guard(data, actorId, ['owner', 'manager']); if (isFail(actor)) return actor;
  const d = data.documents.find((x) => x.id === docId);
  if (!d || d.archived) return fail(ERR.notFound);
  if (!d.propertyId || !operatesProperty(data, actor, d.propertyId)) return fail(propertyDenial(actor));
  if ((verification === 'rejected' || verification === 'correction-requested') && !(note ?? '').trim()) return fail('Add a note so the resident knows what to fix.');
  const documents = data.documents.map((x) => (x.id === docId ? { ...x, verification, verificationNote: note?.trim() || undefined } : x));
  const res = d.residentId ? data.residents.find((r) => r.id === d.residentId) : undefined;
  const next = notify({ ...data, documents }, [d.uploadedBy, res?.tenantId], { type: 'document', title: verification === 'verified' ? 'Document verified' : 'Document needs attention', body: `${d.title}: ${verification.replace('-', ' ')}${note ? '. ' + note.trim() : ''}`, refType: 'document', refId: d.id, href: '/tenant/resident/documents' }, actor.id);
  return done(next, undefined, { title: 'Document updated', message: `Marked ${verification.replace('-', ' ')}.`, type: 'success' });
}

/** Documents are never deleted; archiving hides them from lists. */
export function archiveDocument(data: StoreData, actorId: string | null, docId: string): OpResult<void> {
  const actor = guard(data, actorId); if (isFail(actor)) return actor;
  const d = data.documents.find((x) => x.id === docId);
  if (!d || d.archived) return fail(ERR.notFound);
  const may = d.uploadedBy === actor.id || (d.propertyId && operatesProperty(data, actor, d.propertyId));
  if (!may) return fail(ERR.notAllowed);
  return done({ ...data, documents: data.documents.map((x) => (x.id === docId ? { ...x, archived: true } : x)) }, undefined, { title: 'Document archived', message: 'The record is kept for history.', type: 'info' });
}

/* ------------------------- conversations ------------------------- */

function residentOf(data: StoreData, accountId: string, propertyId: string, liveOnly: boolean): Resident | undefined {
  return data.residents.find((r) => r.tenantId === accountId && r.propertyId === propertyId && (!liveOnly || isLiveResident(r)));
}

/** Is this conversation still valid for both sides? Writing needs a live stay; reading only needs the link to have existed. */
export function conversationAllowed(data: StoreData, c: Conversation, forWrite: boolean): boolean {
  const accs = c.participantIds.map((id) => data.accounts.find((a) => a.id === id));
  if (accs.some((a) => !a || a.status !== 'active')) return false;
  const [owner, mgr, tenant] = [accs.find((a) => a!.role === 'owner'), accs.find((a) => a!.role === 'manager'), accs.find((a) => a!.role === 'tenant')];
  const actorOf = (id?: string) => actorFor(data, id);
  if (c.kind === 'owner-resident') return !!owner && !!tenant && ownsProperty(data, actorOf(owner.id), c.propertyId, true) && !!residentOf(data, tenant.id, c.propertyId, forWrite);
  if (c.kind === 'manager-resident') return !!mgr && !!tenant && managesProperty(data, actorOf(mgr.id), c.propertyId, true) && !!residentOf(data, tenant.id, c.propertyId, forWrite);
  return !!owner && !!mgr && mgr.ownerId === owner.id && ownsProperty(data, actorOf(owner.id), c.propertyId, true) && managesProperty(data, actorOf(mgr.id), c.propertyId, true);
}

export function startConversation(data: StoreData, actorId: string | null, input: { propertyId: string; otherAccountId: string }): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager', 'tenant']); if (isFail(actor)) return actor;
  const other = data.accounts.find((a) => a.id === input.otherAccountId && a.status === 'active');
  if (!other || other.id === actor.id) return fail('You cannot start a conversation with this person.');
  const roles = [actor.role, other.role].sort().join('+');
  const kind: ConversationKind | null = roles === 'owner+tenant' ? 'owner-resident' : roles === 'manager+tenant' ? 'manager-resident' : roles === 'manager+owner' ? 'owner-manager' : null;
  if (!kind) return fail('You cannot start a conversation with this person.');
  const draft: Conversation = { id: '', kind, propertyId: input.propertyId, participantIds: [actor.id, other.id], createdAt: '', lastMessageAt: '' };
  if (!findProperty(data, input.propertyId) || !conversationAllowed(data, draft, true)) return fail('You cannot start a conversation with this person.');
  const existing = data.conversations.find((c) => c.kind === kind && c.propertyId === input.propertyId && c.participantIds.length === 2 && draft.participantIds.every((id) => c.participantIds.includes(id)));
  if (existing) return done(data, existing.id);
  const id = newId('conv', idsOf(data.conversations));
  const at = nowIso();
  return done({ ...data, conversations: [{ ...draft, id, createdAt: at, lastMessageAt: at }, ...data.conversations] }, id);
}

export function sendMessage(data: StoreData, actorId: string | null, conversationId: string, input: { body: string; replyToId?: string; attachmentIds?: string[] }): OpResult<string> {
  const actor = guard(data, actorId, ['owner', 'manager', 'tenant']); if (isFail(actor)) return actor;
  const c = data.conversations.find((x) => x.id === conversationId);
  if (!c || !c.participantIds.includes(actor.id)) return fail('You are not part of this conversation.');
  if (!conversationAllowed(data, c, true)) return fail('You no longer have access to this conversation.');
  const body = input.body.trim();
  const attachmentIds = input.attachmentIds ?? [];
  if (!body && !attachmentIds.length) return fail('Write a message or attach a file.');
  if (body.length > 2000) return fail('Messages can be up to 2000 characters.');
  if (input.replyToId && !data.messages.some((m) => m.id === input.replyToId && m.conversationId === c.id)) return fail('The message you are replying to was not found.');
  for (const aid of attachmentIds) if (!data.documents.some((d) => d.id === aid && d.uploadedBy === actor.id && d.category === 'attachment' && !d.archived)) return fail('Attachments must be files you uploaded.');
  const id = newId('msg', idsOf(data.messages));
  const at = nowIso();
  const msg: Message = { id, conversationId: c.id, senderId: actor.id, body, replyToId: input.replyToId, attachmentIds, createdAt: at, readBy: [actor.id] };
  const next = notify(
    { ...data, messages: [...data.messages, msg], conversations: data.conversations.map((x) => (x.id === c.id ? { ...x, lastMessageAt: at } : x)) },
    c.participantIds, { type: 'message', title: `New message from ${actor.name}`, body: body.slice(0, 80) || 'Sent an attachment', refType: 'conversation', refId: c.id }, actor.id);
  return done(next, id);
}

export function markConversationRead(data: StoreData, actorId: string | null, conversationId: string): OpResult<number> {
  const actor = guard(data, actorId, ['owner', 'manager', 'tenant']); if (isFail(actor)) return actor;
  const c = data.conversations.find((x) => x.id === conversationId);
  if (!c || !c.participantIds.includes(actor.id)) return fail('You are not part of this conversation.');
  if (!conversationAllowed(data, c, false)) return fail('You no longer have access to this conversation.');
  let n = 0;
  const messages = data.messages.map((m) => (m.conversationId === c.id && !m.readBy.includes(actor.id) ? (n++, { ...m, readBy: [...m.readBy, actor.id] }) : m));
  const at = nowIso();
  let touched = n;
  const notifications = data.notifications.map((x) => (x.recipientId === actor.id && !x.read && x.type === 'message' && x.refId === c.id ? (touched++, { ...x, read: true, readAt: at }) : x));
  if (touched === 0) return { ok: true, data, value: 0 };
  return done({ ...data, messages, notifications }, n);
}

/* ------------------------- notifications ------------------------- */

export function markNotificationRead(data: StoreData, actorId: string | null, notificationId: string): OpResult<void> {
  const actor = guard(data, actorId); if (isFail(actor)) return actor;
  const n = data.notifications.find((x) => x.id === notificationId);
  if (!n || n.recipientId !== actor.id) return fail(ERR.notFound);
  if (n.read) return done(data, undefined);
  return done({ ...data, notifications: data.notifications.map((x) => (x.id === n.id ? { ...x, read: true, readAt: nowIso() } : x)) }, undefined);
}

export function markAllNotificationsRead(data: StoreData, actorId: string | null): OpResult<number> {
  const actor = guard(data, actorId); if (isFail(actor)) return actor;
  const at = nowIso();
  let n = 0;
  const notifications = data.notifications.map((x) => (x.recipientId === actor.id && !x.read ? (n++, { ...x, read: true, readAt: at }) : x));
  return done({ ...data, notifications }, n);
}
