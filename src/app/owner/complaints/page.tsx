'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import ComplaintBoard from '@/components/ops/ComplaintBoard';

export default function OwnerComplaints() {
  const { complaints, reviews, properties, currentAccount, activePropertyId, accounts } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId));
  const ids = mine.map((p) => p.id);
  const cs = complaints.filter((c) => ids.includes(c.propertyId));
  const rv = reviews.filter((r) => ids.includes(r.propertyId));
  const mgrActivity = accounts.filter((a) => a.role === 'manager' && a.ownerId === currentAccount?.id);

  return (
    <div className="space-y-8 pb-16 text-slate-900">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Complaints & reviews</h1>
        <p className="text-sm text-slate-500">Monitor what your managers are handling. Reassign staff or escalate when something is stuck.</p>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {[['Open / escalated', cs.filter((c) => ['open', 'escalated'].includes(c.status)).length], ['In progress', cs.filter((c) => ['assigned', 'in-progress'].includes(c.status)).length], ['Fixed & confirmed', cs.filter((c) => ['resolved', 'confirmed'].includes(c.status)).length]].map(([l, v]) => (
          <div key={l as string} className="bg-violet-50 text-slate-900 rounded-2xl p-4"><p className="text-[11px] uppercase font-bold text-slate-500">{l}</p><p className="text-3xl font-black">{v}</p></div>
        ))}
      </div>
      <p className="text-xs text-slate-500">Managers on duty: {mgrActivity.map((m) => `${m.name} (${properties.find((p) => p.id === m.propertyIds?.[0])?.name || 'unassigned'})`).join(' · ') || 'none'}</p>
      <ComplaintBoard list={cs} actor={currentAccount?.name || 'Owner'} mode="owner" />

      <div>
        <h2 className="text-lg font-extrabold text-slate-900 mb-3">Verified resident reviews ({rv.length})</h2>
        <div className="grid md:grid-cols-2 gap-3">
          {rv.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl p-4 text-sm space-y-1">
              <div className="flex justify-between"><b>{properties.find((p) => p.id === r.propertyId)?.name}</b><span className="flex items-center gap-1 text-amber-700 font-bold"><Star className="w-4 h-4 fill-amber-400 text-amber-700" />{r.rating}</span></div>
              <p className="text-xs text-slate-600">{r.text}</p>
              <p className="text-[11px] text-slate-500">Cleanliness {r.cleanliness}/5 · Food {r.food}/5 · Safety {r.safety}/5</p>
            </div>
          ))}
          {rv.length === 0 && <p className="text-sm text-slate-500">No reviews yet.</p>}
        </div>
      </div>
    </div>
  );
}
