'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import PropertyWorkspace from '@/components/workspace/PropertyWorkspace';

export default function OwnerPropertyWorkspace() {
  const { id } = useParams<{ id: string }>();
  return <Suspense fallback={<p className="text-sm text-slate-600">Loading…</p>}><PropertyWorkspace propertyId={id} role="owner" /></Suspense>;
}
