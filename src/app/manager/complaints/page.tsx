'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import ComplaintBoard from '@/components/ops/ComplaintBoard';
import TechnicianDirectory from '@/components/ops/TechnicianDirectory';

export default function ManagerComplaints() {
  const { property } = useManagerProperty();
  const { complaints } = useApp();
  if (!property) return null;
  const mine = complaints.filter((c) => c.propertyId === property.id);
  return (
    <div className="space-y-4 pb-10">
      <div><h1 className="text-xl font-black text-slate-900">Complaints & maintenance</h1>
        <p className="text-xs text-slate-600">Submitted → Seen → Technician → Visit → In progress → Resolution → Resident confirms → Closed. The resident and owner see every step.</p></div>
      <ComplaintBoard list={mine} mode="manager" />
      <TechnicianDirectory propertyIds={[property.id]} />
    </div>
  );
}
