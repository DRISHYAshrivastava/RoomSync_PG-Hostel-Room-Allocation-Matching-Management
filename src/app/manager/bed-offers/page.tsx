'use client';

import React, { Suspense } from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import BedAllocation from '@/components/offers/BedAllocation';

export default function ManagerBedOffers() {
  const { assignedProperties, property } = useManagerProperty();
  const ordered = [...assignedProperties.filter((p) => p.id === property?.id), ...assignedProperties.filter((p) => p.id !== property?.id)];
  return <Suspense fallback={null}><BedAllocation basePath="/manager" properties={ordered} /></Suspense>;
}
