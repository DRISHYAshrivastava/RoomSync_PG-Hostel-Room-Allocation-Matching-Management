'use client';

import React from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import MessManager from '@/components/mess/MessManager';

export default function ManagerMess() {
  const { property } = useManagerProperty();
  if (!property) return <div className="rounded-2xl border border-orange-200 bg-orange-50 p-6 text-sm text-slate-800">No property is assigned to you yet.</div>;
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Mess &amp; Menu</h1><p className="text-sm text-slate-600">Keep the weekly menu of {property.name} up to date. Residents are notified when it changes.</p></div>
      <MessManager key={property.id} property={property} />
    </div>
  );
}
