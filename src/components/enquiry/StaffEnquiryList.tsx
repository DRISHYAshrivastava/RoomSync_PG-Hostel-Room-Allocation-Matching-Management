'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BedDouble, MessageSquare, Phone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { isOpenEnquiry } from '@/lib/ops/enquiries';
import { tenantStaysHere } from '@/lib/ops/enquiryFlow';
import { EnquiryStatusBadge, fmtDateTime } from './enquiryUi';
import { telHref } from '@/lib/phone';
import type { Enquiry } from '@/types';

/** Enquiries for the manager's property. People who already stay here are greyed out with no call, chat or offer. */
export default function StaffEnquiryList({ propertyId, base }: { propertyId?: string; base: '/manager' | '/owner' }) {
  const { enquiries, residents, bedOffers, notifications } = useApp();
  const [tab, setTab] = useState<'new' | 'open' | 'done'>('new');
  const unread = new Set(notifications.filter((n) => !n.read && n.refType === 'enquiry').map((n) => n.refId));
  const mine = enquiries.filter((e) => !propertyId || e.propertyId === propertyId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const stays = (e: Enquiry) => tenantStaysHere({ residents }, e);
  const needs = (e: Enquiry) => isOpenEnquiry(e) && !stays(e) && (e.status === 'pending' || e.status === 'viewed' || !!e.bedRequest || unread.has(e.id));
  const list = mine.filter((e) => (tab === 'new' ? needs(e) : tab === 'open' ? isOpenEnquiry(e) && !stays(e) : !isOpenEnquiry(e) || stays(e)));
  const detail = (e: Enquiry) => (base === '/manager' ? `/manager/enquiries/${e.id}` : `/owner/requests/${e.id}`);
  const tabBtn = (k: typeof tab, label: string, n: number) => <button role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === k ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white shadow' : 'text-slate-700 hover:text-violet-700'}`}>{label} ({n})</button>;
  return (
    <div className="space-y-4 pb-16 text-slate-900">
      <div><h1 className="text-2xl font-black">Tenant enquiries</h1><p className="text-sm text-slate-600">Reply, chat, call, schedule a visit and offer a bed. People who already stay here are greyed out.</p></div>
      <div role="tablist" className="flex w-fit gap-1 rounded-xl border border-violet-200 bg-white p-1">
        {tabBtn('new', 'Needs attention', mine.filter(needs).length)}{tabBtn('open', 'All open', mine.filter((e) => isOpenEnquiry(e) && !stays(e)).length)}{tabBtn('done', 'Closed & residents', mine.filter((e) => !isOpenEnquiry(e) || stays(e)).length)}
      </div>
      {list.length === 0 && <p className="rounded-2xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm text-slate-600">Nothing here right now.</p>}
      <ul className="space-y-2">
        {list.map((e) => {
          const staying = stays(e);
          const openOffer = bedOffers.some((o) => o.status === 'pending' && o.tenantId === e.tenantId && o.propertyId === e.propertyId);
          if (staying) return (
            <li key={e.id} aria-disabled="true" className="rounded-2xl border border-slate-200 bg-slate-100 p-4 text-slate-500">
              <p className="font-extrabold text-slate-600">{e.tenantName}</p><p className="text-xs">Already staying here. Call, chat and offers are off. They can send a new enquiry any time.</p>
              <Link href={detail(e)} className="text-xs font-bold underline">View history</Link>
            </li>);
          return (
            <li key={e.id} className={`rounded-2xl border bg-white p-4 ${unread.has(e.id) ? 'border-violet-400 shadow' : 'border-violet-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="flex flex-wrap items-center gap-2 font-extrabold">{e.tenantName}<EnquiryStatusBadge status={e.status} />{e.bedRequest && !openOffer && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">Asked for a bed</span>}{unread.has(e.id) && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">New activity</span>}</p>
                  <p className="text-xs text-slate-600">{e.propertyName} · {e.tenantCollege} · {fmtDateTime(e.updatedAt)}</p></div>
                {isOpenEnquiry(e) && (
                  <div className="flex flex-wrap gap-2">
                    {telHref(e.tenantPhone) && <a href={telHref(e.tenantPhone)!} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800"><Phone className="h-3.5 w-3.5" />Call</a>}
                    <Link href={detail(e)} className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-800"><MessageSquare className="h-3.5 w-3.5" />Chat &amp; details</Link>
                    {!openOffer && <Link href={`${base}/bed-offers?enquiry=${e.id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-3 py-2 text-xs font-bold text-white"><BedDouble className="h-3.5 w-3.5" />Offer a bed</Link>}
                  </div>)}
              </div>
            </li>);
        })}
      </ul>
    </div>
  );
}
