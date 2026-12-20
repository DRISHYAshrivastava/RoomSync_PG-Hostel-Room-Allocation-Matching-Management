'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';

const stamp = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/**
 * Shown to the owner and the assigned managers when a listing is suspended or removed. It states the status, who set it and why.
 * The listing is hidden from tenants; the records, residents and history stay. Restoring is done by the platform admin.
 */
export default function ListingNotices() {
  const { listingNotices } = useApp();
  if (!listingNotices.length) return null;
  return (
    <div className="mb-5 space-y-2" role="region" aria-label="Listing status notices">
      {listingNotices.map((n) => (
        <div key={n.propertyId} className={`rounded-2xl border p-4 text-sm ${n.status === 'removed' ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
          <p className="font-extrabold"><span className="uppercase">{n.status === 'removed' ? 'Removed' : 'Suspended'}</span>: {n.name}</p>
          <p className="mt-0.5 text-xs">
            {n.by === 'admin' ? 'The platform admin' : n.by === 'owner' ? 'You' : 'The platform'} {n.status === 'removed' ? 'removed' : 'suspended'} this listing{n.at ? ` on ${stamp(n.at)}` : ''}. It is hidden from tenants and cannot receive enquiries. Your residents, payments and records are not affected.
          </p>
          {n.reason && <p className="mt-1 text-xs"><b>Reason:</b> {n.reason}</p>}
          {n.by === 'admin' && <p className="mt-1 text-[11px] opacity-80">Fix the issue and contact the platform admin to ask for a review. Only an admin can restore the listing.</p>}
        </div>
      ))}
    </div>
  );
}
