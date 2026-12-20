'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import ResidentDirectory from '@/components/workspace/ResidentDirectory';

export default function ManagerResidents() {
  const { property } = useManagerProperty();
  const { allResidents } = useApp();
  if (!property) return null;
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Residents</h1>
        <p className="text-sm text-slate-600">{property.name}. Search, filter, register residents and open a profile for rent, documents and messages.</p></div>
      <ResidentDirectory residents={allResidents.filter((r) => r.propertyId === property.id)} basePath="/manager" propertyId={property.id} />
    </div>
  );
}
