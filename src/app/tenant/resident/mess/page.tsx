'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { useMyStay } from '@/lib/useMyStay';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import MessPanel from '@/components/mess/Mess';

/** The mess of the property the resident lives in: today's menu, the weekly menu, and their own review. */
export default function ResidentMess() {
  const { properties, stayProperties } = useApp();
  const { current } = useMyStay();
  if (!current) return (<div><ResidentNav /><NotResident /></div>);
  const prop = [...properties, ...stayProperties].find((p) => p.id === current.propertyId);
  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <div><h1 className="text-2xl font-black text-orange-900">Mess &amp; Food</h1><p className="text-sm text-slate-600">{prop?.name}. See what is served and rate the food. Your review helps future residents.</p></div>
      {prop && <MessPanel property={prop} compactHeader />}
    </div>
  );
}
