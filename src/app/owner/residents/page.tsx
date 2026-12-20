'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import ResidentDirectory from '@/components/workspace/ResidentDirectory';

/** All residents of the owner's properties (or just the one picked in the top bar). Open one to see their rent and payment history. */
export default function OwnerResidents() {
  const { allResidents, properties, currentAccount, activePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id);
  const ids = new Set((activePropertyId === 'all' ? mine : mine.filter((p) => p.id === activePropertyId)).map((p) => p.id));
  const single = ids.size === 1 ? [...ids][0] : undefined;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Residents &amp; Rent</h1>
        <p className="text-sm text-slate-600">Every resident of {single ? mine.find((p) => p.id === single)?.name : 'your properties'}. Click a payment status or a name to see that resident&apos;s full rent and payment history.</p>
      </div>
      <ResidentDirectory residents={allResidents.filter((r) => ids.has(r.propertyId))} basePath="/owner" propertyId={single} />
    </div>
  );
}
