'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { useManagerProperty } from '@/components/ops/useManagerProperty';
import StatusBadge from '@/components/ops/StatusBadge';
import { formatINR } from '@/lib/utils';

export default function ManagerResidents() {
  const { property } = useManagerProperty();
  const { residents, updateResident, removeResident, addToast } = useApp();
  if (!property) return null;
  const mine = residents.filter((r) => r.propertyId === property.id);
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-black text-slate-900">Residents & rent</h1>
        <p className="text-sm text-slate-600">Verify payment proof, issue receipts and keep documents complete.</p></div>
      <div className="bg-white border border-violet-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-violet-50 text-slate-600 uppercase text-[10px]"><tr>
            {['Resident', 'Room / Bed', 'Rent', 'Paid', 'Balance', 'Status', 'Documents', 'Action'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {mine.map((r) => {
              const bal = Math.max(r.rent - r.paid, 0);
              const st = bal === 0 ? 'paid' : r.paid > 0 ? 'partial' : 'due';
              const docsDone = Object.values(r.docs).filter(Boolean).length;
              return (
                <tr key={r.id} className="border-t border-violet-100 text-slate-800">
                  <td className="px-3 py-2.5 font-bold">{r.name}</td>
                  <td className="px-3">{r.roomNo} / {r.bed}</td>
                  <td className="px-3">{formatINR(r.rent)}</td>
                  <td className="px-3">{formatINR(r.paid)}</td>
                  <td className="px-3 font-bold text-rose-600">{formatINR(bal)}</td>
                  <td className="px-3"><StatusBadge value={st} />{r.proof === 'uploaded' && <span className="ml-1 text-[10px] text-amber-700 font-bold">proof uploaded</span>}</td>
                  <td className="px-3">{docsDone === 4 ? <span className="text-emerald-700 font-bold">Complete</span> : <span className="text-amber-700 font-bold">{4 - docsDone} pending</span>}</td>
                  <td className="px-3 space-x-1 whitespace-nowrap">
                    {r.proof === 'uploaded' && <button className="btn-mini bg-gradient-to-r from-sky-600 to-violet-600" onClick={() => { updateResident(r.id, { paid: r.rent, proof: 'verified' }); addToast('Payment verified', `Receipt issued to ${r.name}.`, 'success'); }}>Verify & send receipt</button>}
                    {bal > 0 && r.proof !== 'uploaded' && <button className="btn-mini bg-amber-600" onClick={() => addToast('Reminder sent', `${r.name} was reminded about ${formatINR(bal)}.`, 'info')}>Remind</button>}
                    <button className="btn-mini bg-violet-200" onClick={() => { if (window.confirm(`Check out ${r.name}? The bed becomes vacant.`)) removeResident(r.id); }}>Check out</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
