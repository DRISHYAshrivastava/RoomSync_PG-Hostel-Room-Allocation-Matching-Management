// Read-side helpers for the shared Messages screen. Pure functions: they only reshape what the store
// already filtered for the signed-in account, so they cannot reveal a conversation the account is not in.
import type { Conversation, ConversationKind, DocumentRecord, Message, Property, UserRole } from '@/types';
import type { Contact } from './selectors';

export const KIND_LABEL: Record<ConversationKind, string> = {
  'owner-resident': 'Owner and resident',
  'manager-resident': 'Manager and resident',
  'owner-manager': 'Owner and manager',
};
export const ROLE_NOUN: Record<UserRole, string> = { tenant: 'Resident', owner: 'Owner', manager: 'Manager', admin: 'Admin' };

export interface ConversationSummary {
  conversation: Conversation;
  otherId: string;
  otherName: string;
  otherRole?: UserRole;
  propertyName: string;
  last?: Message;
  /** Messages from the other side that this account has not opened yet. */
  unread: number;
  /** Whether the last message was written by this account. */
  lastIsMine: boolean;
  /** For the last message sent by this account: has the other side opened it? */
  lastSeen: boolean;
}

export const isUnreadFor = (m: Message, accountId: string) => m.senderId !== accountId && !m.readBy.includes(accountId);

export function unreadCount(messages: Message[], conversationId: string, accountId: string): number {
  let n = 0;
  for (const m of messages) if (m.conversationId === conversationId && isUnreadFor(m, accountId)) n++;
  return n;
}

export function totalUnread(messages: Message[], conversations: Conversation[], accountId: string): number {
  const ids = new Set(conversations.map((c) => c.id));
  let n = 0;
  for (const m of messages) if (ids.has(m.conversationId) && isUnreadFor(m, accountId)) n++;
  return n;
}

export function summarizeConversations(accountId: string, conversations: Conversation[], messages: Message[], contacts: Contact[], properties: Property[]): ConversationSummary[] {
  const byConv = new Map<string, Message[]>();
  for (const m of messages) { const l = byConv.get(m.conversationId); if (l) l.push(m); else byConv.set(m.conversationId, [m]); }
  return conversations.map((c) => {
    const list = (byConv.get(c.id) ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const last = list[list.length - 1];
    const otherId = c.participantIds.find((id) => id !== accountId) ?? '';
    const other = contacts.find((x) => x.accountId === otherId);
    const lastIsMine = !!last && last.senderId === accountId;
    return {
      conversation: c, otherId, otherName: other?.name ?? 'Former contact', otherRole: other?.role,
      propertyName: properties.find((p) => p.id === c.propertyId)?.name ?? 'Property',
      last, unread: list.filter((m) => isUnreadFor(m, accountId)).length, lastIsMine,
      lastSeen: lastIsMine && !!last && last.readBy.some((id) => id !== accountId),
    };
  }).sort((a, b) => (b.last?.createdAt ?? b.conversation.lastMessageAt).localeCompare(a.last?.createdAt ?? a.conversation.lastMessageAt));
}

export interface SearchHit { summary: ConversationSummary; snippet?: string }

/** Matches the other person, the property, message text and attachment file names. An empty query matches everything. */
export function searchConversations(summaries: ConversationSummary[], messages: Message[], documents: DocumentRecord[], query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return summaries.map((summary) => ({ summary }));
  const hits: SearchHit[] = [];
  for (const s of summaries) {
    if (s.otherName.toLowerCase().includes(q) || s.propertyName.toLowerCase().includes(q) || KIND_LABEL[s.conversation.kind].toLowerCase().includes(q)) { hits.push({ summary: s }); continue; }
    const msgs = messages.filter((m) => m.conversationId === s.conversation.id);
    let snippet: string | undefined;
    for (const m of [...msgs].reverse()) {
      const files = m.attachmentIds.map((id) => documents.find((d) => d.id === id)).filter((d): d is DocumentRecord => !!d);
      if (m.body.toLowerCase().includes(q)) { snippet = m.body; break; }
      const f = files.find((d) => d.fileName.toLowerCase().includes(q) || d.title.toLowerCase().includes(q));
      if (f) { snippet = `Attachment: ${f.fileName}`; break; }
    }
    if (snippet) hits.push({ summary: s, snippet });
  }
  return hits;
}
