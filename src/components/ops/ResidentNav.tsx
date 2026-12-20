'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUnreadMessages } from '@/components/messages/useUnread';
import { useApp } from '@/context/AppContext';
import { useMyStay } from '@/lib/useMyStay';

const TABS = [
  { href: '/tenant/resident', label: 'My Stay' },
  { href: '/tenant/resident/documents', label: 'Documents' },
  { href: '/tenant/resident/payments', label: 'Payment History' },
  { href: '/tenant/resident/mess', label: 'Mess & Food', mess: true },
  { href: '/tenant/resident/messages', label: 'Messages' },
  { href: '/tenant/resident/complaints', label: 'Complaints' },
  { href: '/tenant/resident/review', label: 'Review & Photos' },
  { href: '/tenant/resident/previous', label: 'Previous PGs' },
  { href: '/tenant/bed-offers', label: 'Bed Offers' },
];
export default function ResidentNav() {
  const path = usePathname();
  const unread = useUnreadMessages();
  const { bedOffers, properties, stayProperties } = useApp();
  const { stays, current, select } = useMyStay();
  const openOffers = bedOffers.filter((o) => o.status === 'pending').length;
  const nameOf = (id: string) => [...properties, ...stayProperties].find((p) => p.id === id)?.name ?? 'Property';
  return (
    <div className="mb-5 space-y-3">
      {stays.length > 1 && (
        <label className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700">
          You stay at {stays.length} properties. Showing
          <select className="rounded-xl border border-violet-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900" value={current?.id} onChange={(e) => select(e.target.value)} aria-label="Choose which stay to view">
            {stays.map((r) => <option key={r.id} value={r.id}>{nameOf(r.propertyId)} · Room {r.roomNo}, Bed {r.bed}</option>)}
          </select>
        </label>
      )}
      <div className="flex max-w-full gap-1 overflow-x-auto bg-white border border-violet-200 p-1 rounded-xl w-fit">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-xs font-bold ${path === t.href ? (t.mess ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow' : 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow') : t.mess ? 'text-orange-700 hover:text-orange-900' : 'text-slate-700 hover:text-violet-700'}`}>
            {t.label}{t.label === 'Messages' && unread > 0 && <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">{unread}</span>}
            {t.label === 'Bed Offers' && openOffers > 0 && <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">{openOffers}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
