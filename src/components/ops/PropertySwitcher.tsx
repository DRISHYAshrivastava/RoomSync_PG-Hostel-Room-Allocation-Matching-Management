'use client';

import React from 'react';
import { Building2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';

// Owner: one tap to switch property; the choice applies to every owner tab.
export default function PropertySwitcher() {
  const { properties, currentAccount, activePropertyId, setActivePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id);
  const options = [{ id: 'all', name: `All properties (${mine.length})` }, ...mine];
  return (
    <div role="group" aria-label="Choose property" className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1">
      {options.map((p) => {
        const on = p.id === activePropertyId;
        return (
          <button key={p.id} type="button" aria-pressed={on} onClick={() => setActivePropertyId(p.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${on ? 'border-violet-600 bg-violet-600 text-white' : 'border-violet-200 bg-white text-slate-700 hover:border-violet-500'}`}>
            <Building2 className="h-3.5 w-3.5" />{p.name}
          </button>
        );
      })}
    </div>
  );
}
