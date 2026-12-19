'use client';

import { useApp } from '@/context/AppContext';
import React from 'react';
import TechnicianDirectory from '@/components/ops/TechnicianDirectory';

export default function OwnerStaff() {
  const { activePropertyId } = useApp();
  return (
    <div className="space-y-3 pb-10 text-slate-900">
      <div><h1 className="text-xl font-black text-slate-900">Staff details</h1>
        <p className="text-xs text-slate-600">Technicians and other staff across your properties. Managers can use the same list when assigning complaints.</p></div>
      <TechnicianDirectory key={activePropertyId} propertyIds={activePropertyId === 'all' ? undefined : [activePropertyId]} />
    </div>
  );
}
