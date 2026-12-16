'use client';

import React, { useState } from 'react';
import { Search, BadgeCheck, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function AdminListingsPage() {
  const { properties, updateProperty, removeProperty, moderateListing } = useApp();
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const list = properties.filter((p) => (p.name + p.locality + p.ownerName).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5 pb-16 text-slate-800">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-2xl font-black text-slate-900">Property listings ({properties.length})</h2>
          <p className="text-xs text-slate-500">Verify photos and ownership proof, or remove a listing that is fake or flagged by tenants.</p></div>
        <div className="relative"><Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search property, area, owner" className="pl-9 pr-3 py-2 rounded-xl border border-violet-200 bg-white text-xs text-slate-900" /></div>
      </div>
      <div className="bg-white border border-violet-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500 uppercase text-[10px]"><tr>{['Property', 'Owner', 'Locality', 'Beds', 'Docs', 'Verification', 'Actions'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-t border-violet-200">
                <td className="px-4 py-3 font-bold text-slate-900">{p.name}</td>
                <td className="px-4">{p.ownerName}</td>
                <td className="px-4 text-slate-500">{p.locality}</td>
                <td className="px-4">{p.totalBeds - p.availableBeds}/{p.totalBeds}</td>
                <td className="px-4 text-slate-500">Photos ({p.images.length}) · ownership proof</td>
                <td className="px-4">{p.verified ? <span className="inline-flex items-center gap-1 text-emerald-700 font-bold"><BadgeCheck className="w-3.5 h-3.5" />Verified</span> : <span className="text-amber-700 font-bold">Pending review</span>}</td>
                <td className="px-4 space-x-1 whitespace-nowrap">
                  {(p.listingStatus ?? 'active') !== 'active' && <span className="text-[10px] font-extrabold uppercase text-rose-700 mr-1">{p.listingStatus}</span>}
                  <button className="btn-mini bg-sky-700" onClick={() => updateProperty(p.id, { verified: !p.verified })}>{p.verified ? 'Unverify' : 'Approve'}</button>
                  {(p.listingStatus ?? 'active') !== 'active'
                    ? <button className="btn-mini bg-emerald-600" onClick={() => { const r = window.prompt('Reason for restoring this listing?'); if (r) moderateListing({ propertyId: p.id, action: 'restore', reason: r }); }}>Restore</button>
                    : confirm === p.id
                    ? <><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" aria-label="Reason for removal" className="px-2 py-1 rounded-lg border border-violet-300 bg-white text-[11px] text-slate-900 w-40" /><button className="btn-mini bg-rose-700" onClick={() => { if (removeProperty(p.id, reason).ok) { setConfirm(null); setReason(''); } }}>Confirm remove</button><button className="btn-mini bg-violet-200" onClick={() => { setConfirm(null); setReason(''); }}>Cancel</button></>
                    : <button className="btn-mini bg-rose-600" onClick={() => setConfirm(p.id)}><Trash2 className="w-3 h-3" /> Remove</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
