'use client';

import { useApp } from '@/context/AppContext';
import React from 'react';
import ManagersPanel from '@/components/workspace/ManagersPanel';

export default function OwnerManagers() {
  const { activePropertyId } = useApp();
  return (
    <div className="space-y-5 pb-16 text-slate-900">
      <div><h1 className="text-2xl font-black text-slate-900">PG managers</h1>
        <p className="text-sm text-slate-600">Approve manager requests, edit details, deactivate, and assign one or more of your properties.</p></div>
      <ManagersPanel propertyId={activePropertyId === 'all' ? undefined : activePropertyId} />
    </div>
  );
}
