'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import ComplaintBoard from '@/components/ops/ComplaintBoard';
import TechnicianDirectory from '@/components/ops/TechnicianDirectory';
import { PropertyReviewCard } from '@/components/ops/PropertyReviews';
import { bucketOf } from '@/lib/complaints';
import { reviewStats } from '@/lib/reviews';

type Tab = 'complaints' | 'reviews' | 'technicians';

export default function OwnerComplaints() {
  const { complaints, reviews, properties, currentAccount, activePropertyId } = useApp();
  const [tab, setTab] = useState<Tab>('complaints');
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId));
  const ids = mine.map((p) => p.id);
  const cs = complaints.filter((c) => ids.includes(c.propertyId));
  const rv = reviews.filter((r) => ids.includes(r.propertyId));
  const all = reviewStats(rv);
  const stat = (label: string, v: number | string, tone: string) => <div className={`rounded-xl px-3 py-2 ${tone}`}><p className="text-[10px] font-bold uppercase tracking-wide opacity-80">{label}</p><p className="text-xl font-black leading-tight">{v}</p></div>;
  return (
    <div className="space-y-3 pb-10 text-slate-900">
      <div><h1 className="text-xl font-black text-slate-900">Complaints, technicians & reviews</h1>
        <p className="text-xs text-slate-600">Every property you own. Managers act on complaints; you see the same timeline and can step in.</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stat('New', cs.filter((c) => bucketOf(c) === 'new').length, 'bg-amber-100 text-amber-900')}
        {stat('In progress', cs.filter((c) => bucketOf(c) === 'active').length, 'bg-violet-100 text-violet-900')}
        {stat('Awaiting resident', cs.filter((c) => bucketOf(c) === 'review').length, 'bg-sky-100 text-sky-900')}
        {stat('Avg rating', all.count ? `${all.rating} (${all.count})` : '–', 'bg-emerald-100 text-emerald-900')}
      </div>
      <div className="flex gap-1" role="tablist">
        {([['complaints', `Complaints ${cs.length}`], ['reviews', `Reviews ${all.count}`], ['technicians', 'Technicians']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${tab === k ? 'bg-gradient-to-r from-sky-600 to-violet-600 text-white' : 'bg-white text-slate-700 ring-1 ring-violet-200'}`}>{l}</button>))}
      </div>
      {tab === 'complaints' && <ComplaintBoard list={cs} mode="owner" />}
      {tab === 'reviews' && <div className="grid gap-2 lg:grid-cols-2">{mine.map((p) => <PropertyReviewCard key={p.id} property={p} reviews={rv.filter((r) => r.propertyId === p.id)} />)}</div>}
      {tab === 'technicians' && <TechnicianDirectory />}
    </div>
  );
}
