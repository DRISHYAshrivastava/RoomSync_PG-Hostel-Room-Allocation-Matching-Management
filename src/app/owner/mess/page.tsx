'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import MessManager from '@/components/mess/MessManager';

/** The owner's mess page: follows the property chosen in the top bar. */
export default function OwnerMess() {
  const { properties, currentAccount, activePropertyId, setActivePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id && p.listingStatus !== 'removed');
  const property = mine.find((p) => p.id === activePropertyId) ?? mine[0];
  if (!property) return <div className="rounded-2xl border border-orange-200 bg-orange-50 p-6 text-sm text-slate-800">Add a property first. Then you can set up its mess and menu here.</div>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-black text-slate-900">Mess &amp; Menu</h1><p className="text-sm text-slate-600">Upload and update what your hostel serves. Tenants see it while they search and explore.</p></div>
        {mine.length > 1 && <label className="text-xs font-bold text-slate-700">Property <select className="ml-2 rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm" value={property.id} onChange={(e) => setActivePropertyId(e.target.value)}>{mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
      </div>
      <MessManager key={property.id} property={property} />
    </div>
  );
}
