'use client';

import React, { Suspense } from 'react';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import PropertyWorkspace from '@/components/workspace/PropertyWorkspace';

export default function ManagerPropertyWorkspace() {
  const { property } = useManagerProperty();
  if (!property) return null;
  return <Suspense fallback={<p className="text-sm text-slate-600">Loading…</p>}><PropertyWorkspace propertyId={property.id} role="manager" /></Suspense>;
}
