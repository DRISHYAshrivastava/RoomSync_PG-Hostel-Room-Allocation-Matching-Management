'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Home } from 'lucide-react';

// Tenant dropdown: "PG Search" (explore new PGs) <-> "Resident" (my current PG)
export default function ModeSwitch() {
  const router = useRouter();
  const inResident = usePathname().startsWith('/tenant/resident');
  return (
    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
      {inResident ? <Home className="w-4 h-4 text-teal-600" /> : <Search className="w-4 h-4 text-indigo-600" />}
      <select value={inResident ? 'resident' : 'search'}
        onChange={(e) => router.push(e.target.value === 'resident' ? '/tenant/resident' : '/tenant/dashboard')}
        className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white text-slate-800">
        <option value="search">Mode: PG Search</option>
        <option value="resident">Mode: Resident (my PG)</option>
      </select>
    </label>
  );
}
