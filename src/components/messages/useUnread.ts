'use client';

import { useApp } from '@/context/AppContext';
import { totalUnread } from '@/lib/messaging';

/** Unread messages for the signed-in account, across every conversation they are in. */
export function useUnreadMessages(): number {
  const { currentAccount, conversations, messages } = useApp();
  return currentAccount ? totalUnread(messages, conversations, currentAccount.id) : 0;
}
