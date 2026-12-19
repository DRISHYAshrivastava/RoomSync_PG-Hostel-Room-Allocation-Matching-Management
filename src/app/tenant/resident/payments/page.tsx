'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import ResidentNav from '@/components/ops/ResidentNav';
import NotResident from '@/components/ops/NotResident';
import PaymentHistory from '@/components/workspace/PaymentHistory';

/** The resident's own rent and payment history. The store only ever returns this tenant's records. */
export default function ResidentPayments() {
  const { allResidents, properties: listed, stayProperties, currentAccount, payments } = useApp();
  const mine = allResidents.filter((r) => r.tenantId === currentAccount?.id);
  const current = mine.find((r) => (r.status ?? 'active') !== 'checked-out') ?? mine[mine.length - 1];
  if (!current) return (<div><ResidentNav /><NotResident /></div>);
  const prop = [...listed, ...stayProperties].find((p) => p.id === current.propertyId);
  const myPayments = payments.filter((p) => p.tenantId === currentAccount?.id || mine.some((r) => r.id === p.residentId));

  return (
    <div className="space-y-5 pb-16">
      <ResidentNav />
      <div>
        <h1 className="text-2xl font-black text-slate-900">Payment history</h1>
        <p className="text-sm text-slate-600">{prop?.name} · Room {current.roomNo} / Bed {current.bed}. Your monthly rent, what you have paid and what is still due.</p>
      </div>
      <PaymentHistory payments={myPayments} residentName={current.name} />
    </div>
  );
}
