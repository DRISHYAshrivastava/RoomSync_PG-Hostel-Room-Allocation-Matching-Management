'use client';

import React, { Suspense } from 'react';
import { useApp } from '@/context/AppContext';
import BedAllocation from '@/components/offers/BedAllocation';

export default function OwnerBedOffers() {
  const { properties, currentAccount, activePropertyId } = useApp();
  const mine = properties.filter((p) => p.ownerId === currentAccount?.id && p.listingStatus !== 'removed');
  const ordered = [...mine.filter((p) => p.id === activePropertyId), ...mine.filter((p) => p.id !== activePropertyId)];
  return <Suspense fallback={null}><BedAllocation key={activePropertyId} basePath="/owner" properties={ordered} /></Suspense>;
}
