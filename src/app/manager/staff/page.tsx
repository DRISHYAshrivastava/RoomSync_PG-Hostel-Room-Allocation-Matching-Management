'use client';

import React from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import TechnicianDirectory from '@/components/ops/TechnicianDirectory';

export default function ManagerStaff() {
  const { assignedProperties } = useManagerProperty();
  return (
    <div className="space-y-3 pb-10 text-slate-900">
      <div><h1 className="text-xl font-black text-slate-900">Staff details</h1>
        <p className="text-xs text-slate-600">Technicians for your assigned properties. Add, edit or remove them.</p></div>
      <TechnicianDirectory propertyIds={assignedProperties.map((p) => p.id)} />
    </div>
  );
}
