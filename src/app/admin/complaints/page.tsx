'use client';

import React from 'react';
import { Lock } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';

// Admin sees complaint activity platform-wide, but not resident names or contact details.
export default function AdminComplaints() {
  const { complaints } = useApp();
  const count = (s: string[]) => complaints.filter((c) => s.includes(c.status)).length;
  return (
    <div className="space-y-5 pb-16 text-slate-100">
      <div><h2 className="text-2xl font-black text-white">Complaint monitor</h2>
        <p className="text-xs text-slate-400">What is happening across every property. Resident identities are hidden.</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Total', complaints.length], ['Open', count(['open'])], ['Escalated', count(['escalated'])], ['Fixed / confirmed', count(['resolved', 'confirmed'])]].map(([l, v]) => (
          <div key={l as string} className="bg-slate-900 border border-slate-800 rounded-2xl p-4"><p className="text-[11px] uppercase font-bold text-slate-400">{l}</p><p className="text-3xl font-black text-white">{v}</p></div>))}
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-400"><Lock className="w-3.5 h-3.5" /> Resident details are not shown to admins.</div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-400 uppercase text-[10px]"><tr>{['ID', 'Property', 'Category', 'Issue', 'Priority', 'Status', 'Raised'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {complaints.map((c) => (
              <tr key={c.id} className="border-t border-slate-800">
                <td className="px-4 py-3 font-bold text-white">{c.id}</td><td className="px-4">{c.propertyName}</td><td className="px-4 text-slate-400">{c.category}</td>
                <td className="px-4">{c.title}</td><td className="px-4"><StatusBadge value={c.priority} /></td><td className="px-4"><StatusBadge value={c.status} /></td>
                <td className="px-4 text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
