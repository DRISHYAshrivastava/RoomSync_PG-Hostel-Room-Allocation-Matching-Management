'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUnreadMessages } from '@/components/messages/useUnread';

const TABS = [
  { href: '/tenant/resident', label: 'My Stay' },
  { href: '/tenant/resident/documents', label: 'Documents' },
  { href: '/tenant/resident/payments', label: 'Payment History' },
  { href: '/tenant/resident/messages', label: 'Messages' },
  { href: '/tenant/resident/complaints', label: 'Complaints' },
  { href: '/tenant/resident/review', label: 'Review & Photos' },
];
export default function ResidentNav() {
  const path = usePathname();
  const unread = useUnreadMessages();
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto bg-white border border-violet-200 p-1 rounded-xl w-fit mb-5">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href}
          className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-xs font-bold ${path === t.href ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow' : 'text-slate-700 hover:text-violet-700'}`}>
          {t.label}{t.label === 'Messages' && unread > 0 && <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">{unread}</span>}
        </Link>
      ))}
    </div>
  );
}
