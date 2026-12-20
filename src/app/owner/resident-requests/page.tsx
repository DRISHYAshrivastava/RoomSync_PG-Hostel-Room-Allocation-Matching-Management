'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import ResidentRequestsPanel from '@/components/workspace/ResidentRequestsPanel';

export default function OwnerResidentRequests() {
  const { properties, currentAccount, activePropertyId } = useApp();
  const ids = properties.filter((p) => p.ownerId === currentAccount?.id && (activePropertyId === 'all' || p.id === activePropertyId)).map((p) => p.id);
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Resident requests</h1>
        <p className="text-sm text-slate-600">Checkout and roommate-change requests across your properties. Approving a checkout frees the bed and archives the stay. Nothing is deleted.</p></div>
      <ResidentRequestsPanel propertyIds={ids} basePath="/owner" />
    </div>
  );
}
