'use client';

import StaffSummary from '@/components/ops/StaffSummary';
import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import StatusBadge from '@/components/ops/StatusBadge';
import { EnquiryStatusBadge } from '@/components/enquiry/enquiryUi';
import { formatINR } from '@/lib/utils';

export default function ManagerDashboard() {
  const { property } = useManagerProperty();
  const { rooms, residents, complaints, enquiries, updateEnquiryStatus } = useApp();
  if (!property) return null;
  const beds = rooms.filter((r) => r.propertyId === property.id).flatMap((r) => r.beds);
  const vacant = beds.filter((b) => b.status === 'vacant').length;
  const notice = beds.filter((b) => b.status === 'notice').length;
  const res = residents.filter((r) => r.propertyId === property.id);
  const balance = res.reduce((a, r) => a + Math.max(r.rent - r.paid, 0), 0);
  const cs = complaints.filter((c) => c.propertyId === property.id);
  const enq = enquiries.filter((e) => e.propertyId === property.id);
  const stats = [
    ['Beds filled', `${beds.length - vacant} / ${beds.length}`, 'bg-indigo-50 text-indigo-800'],
    ['Vacant beds', `${vacant}`, 'bg-emerald-50 text-emerald-800'],
    ['On notice', `${notice}`, 'bg-amber-50 text-amber-800'],
    ['Open complaints', `${cs.filter((c) => !['confirmed', 'resolved', 'closed'].includes(c.status)).length}`, 'bg-rose-50 text-rose-800'],
    ['Rent balance due', formatINR(balance), 'bg-violet-100 text-slate-800'],
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {stats.map(([l, v, c]) => (<div key={l} className={`rounded-2xl p-4 border border-violet-200 shadow-sm ${c}`}><p className="text-[11px] font-bold uppercase opacity-90">{l}</p><p className="text-2xl font-black">{v}</p></div>))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-violet-200 p-5 space-y-3">
          <h2 className="font-extrabold text-slate-900">Enquiries & visits</h2>
          {enq.length === 0 && <p className="text-sm text-slate-600">No enquiries for this property.</p>}
          {enq.slice(0, 5).map((e) => residents.some((r) => r.tenantId === e.tenantId && r.propertyId === e.propertyId) ? (
            <div key={e.id} aria-disabled="true" className="border border-slate-200 bg-slate-100 rounded-xl p-3 text-sm text-slate-500"><b>{e.tenantName}</b><p className="text-xs">Already staying here. Call, chat and offers are off.</p></div>
          ) : (
            <div key={e.id} className="border border-violet-200 rounded-xl p-3 text-sm space-y-1">
              <div className="flex justify-between"><b>{e.tenantName}</b><EnquiryStatusBadge status={e.status} /></div>
              <p className="text-xs text-slate-600">{e.tenantCollege} · move-in {e.preferredMoveInDate}{e.visitDate ? ` · visit ${e.visitDate}` : ''}</p>
              <div className="flex gap-2 pt-1">
                {(e.status === 'pending' || e.status === 'viewed') && <>
                  <button onClick={() => updateEnquiryStatus(e.id, 'visit-scheduled', 'Sat, 11:00 AM')} className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600">Book visit (Sat 11:00)</button>
                  <button onClick={() => updateEnquiryStatus(e.id, 'accepted')} className="btn-mini bg-sky-700">Accept</button></>}
                                {(e.status === 'visit-scheduled' || e.status === 'rescheduled') && <Link href={`/manager/bed-offers?enquiry=${e.id}`} className="btn-mini bg-emerald-600">Offer a bed</Link>}
                <Link href={`/manager/enquiries/${e.id}`} className="btn-mini bg-violet-600">Open</Link>
              </div>
            </div>
          ))}
        </section>
        <section className="bg-white rounded-2xl border border-violet-200 p-5 space-y-3">
          <div className="flex justify-between items-center"><h2 className="font-extrabold text-slate-900">Latest complaints</h2><Link href="/manager/complaints" className="text-xs font-bold text-indigo-600">Manage all</Link></div>
          {cs.slice(0, 5).map((c) => (
            <div key={c.id} className="flex items-center justify-between text-sm border-b border-violet-100 pb-2"><span><b>{c.id}</b> {c.title}</span><StatusBadge value={c.status} /></div>
          ))}
          {cs.length === 0 && <p className="text-sm text-slate-600">No complaints. 🎉</p>}
        </section>
      </div>
      <StaffSummary href="/manager/staff" propertyIds={[property.id]} />
    </div>
  );
}
