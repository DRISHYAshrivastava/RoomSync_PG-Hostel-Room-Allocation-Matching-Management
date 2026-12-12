'use client';

import React from 'react';
import { Building2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';

// Owner: switch between all owned properties
export default function PropertySwitcher() {
  const { properties, currentAccount, activePropertyId, setActivePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id);
  return (
    <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
      <Building2 className="w-4 h-4 text-violet-600" />
      <span className="hidden sm:inline">Viewing:</span>
      <select value={activePropertyId} onChange={(e) => setActivePropertyId(e.target.value)}
        className="bg-white border border-violet-300 rounded-lg px-2 py-1.5 text-xs text-slate-900">
        <option value="all">All my properties ({mine.length})</option>
        {mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  );
}
