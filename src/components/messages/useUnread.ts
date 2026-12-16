'use client';

import { useApp } from '@/context/AppContext';
import { useTrust } from '@/lib/trust';
import { totalUnread } from '@/lib/messaging';

/** Unread messages for the signed-in account, across every conversation they are in. */
export function useUnreadMessages(): number {
  const { currentAccount, conversations, messages, activePropertyId } = useApp();
  const mine = currentAccount?.role === 'owner' && activePropertyId !== 'all' ? conversations.filter((c) => c.propertyId === activePropertyId) : conversations;
  return currentAccount ? totalUnread(messages, mine, currentAccount.id) : 0;
}

/** Everything unread in the Inbox: direct messages, enquiry chats and admin chat. */
export function useInboxUnread(): number {
  const direct = useUnreadMessages();
  const { currentAccount, enquiries, properties, activePropertyId } = useApp();
  const { chat } = useTrust();
  if (!currentAccount) return 0;
  const { id: me, role } = currentAccount;
  if (role === 'admin') return chat.filter((m) => !m.read && !m.fromAdmin && !m.userId.startsWith('enq:')).length;
  const mine = new Set(enquiries.filter((e) => role === 'tenant' ? e.tenantId === me
    : role === 'owner' && properties.some((p) => p.id === e.propertyId && p.ownerId === me) && (activePropertyId === 'all' || e.propertyId === activePropertyId))
    .map((e) => `enq:${e.id}`));
  return direct + chat.filter((m) => !m.read && ((m.userId === me && m.fromAdmin) || (mine.has(m.userId) && m.fromAdmin === (role === 'tenant')))).length;
}
