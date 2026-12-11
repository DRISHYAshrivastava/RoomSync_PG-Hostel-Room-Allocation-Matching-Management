'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import ComplaintBoard from '@/components/ops/ComplaintBoard';

export default function ManagerComplaints() {
  const { property, manager } = useManagerProperty();
  const { complaints } = useApp();
  if (!property) return null;
  const mine = complaints.filter((c) => c.propertyId === property.id);
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Complaints & maintenance</h1>
        <p className="text-sm text-slate-500">Open → Assigned → In progress → Fixed → Resident confirms.</p></div>
      <ComplaintBoard list={mine} actor={manager?.name || 'Manager'} mode="manager" />
    </div>
  );
}
