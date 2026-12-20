'use client';

import React from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import ResidentRequestsPanel from '@/components/workspace/ResidentRequestsPanel';

export default function ManagerResidentRequests() {
  const { property } = useManagerProperty();
  if (!property) return null;
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Resident requests</h1>
        <p className="text-sm text-slate-600">{property.name}. Approve or reject checkout and roommate-change requests. Approving a checkout frees the bed and archives the stay. Nothing is deleted.</p></div>
      <ResidentRequestsPanel propertyIds={[property.id]} basePath="/manager" />
    </div>
  );
}
