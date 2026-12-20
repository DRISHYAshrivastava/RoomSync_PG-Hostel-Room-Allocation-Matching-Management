'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import AllocationPanel from '@/components/ops/AllocationPanel';

export default function OwnerAllocation() {
  const { properties, currentAccount, activePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id);
  const [pick, setPick] = useState('');
  const pid = activePropertyId !== 'all' ? activePropertyId : pick || mine[0]?.id || '';
  return (
    <div className="space-y-4 pb-16 text-slate-900">
      <div><h1 className="text-2xl font-black text-slate-900">Roommate allocation</h1>
        <p className="text-sm text-slate-500">Smart matching (rule-based weighted scoring, not an external AI) ranks candidates for every vacant bed against all current roommates, budget, room size and property rules.</p></div>
      {activePropertyId === 'all' && (
        <select value={pid} onChange={(e) => setPick(e.target.value)} className="bg-violet-50 text-slate-900 border border-violet-200 rounded-lg px-3 py-2 text-xs">
          {mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>)}
      {pid ? <AllocationPanel propertyId={pid} /> : <p className="text-slate-500 text-sm">Add a property first.</p>}
    </div>
  );
}
