'use client';

import React from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import AllocationPanel from '@/components/ops/AllocationPanel';

export default function ManagerAllocation() {
  const { property } = useManagerProperty();
  if (!property) return null;
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Smart roommate allocation</h1>
        <p className="text-sm text-slate-600">For each vacant bed, candidates are ranked by sleep, cleanliness, food, noise, social and budget fit with the current roommate. Open a bed to allocate.</p></div>
      <AllocationPanel propertyId={property.id} />
    </div>
  );
}
