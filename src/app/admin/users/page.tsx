'use client';

import React, { useState } from 'react';
import { Search, ShieldAlert, Lock } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';

export default function AdminUsersPage() {
  const { accounts, properties, residents, toggleSuspend, removeAccount } = useApp();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<'all' | 'owner' | 'manager'>('all');
  const [confirm, setConfirm] = useState<string | null>(null);

  const staff = accounts.filter((a) => (a.role === 'owner' || a.role === 'manager') && (role === 'all' || a.role === role) &&
    (a.name + a.email).toLowerCase().includes(q.toLowerCase()));
  const target = accounts.find((a) => a.id === confirm);

  return (
    <div className="space-y-5 pb-16 text-slate-800">
      <div>
        <h2 className="text-2xl font-black text-slate-900">Owners & managers</h2>
        <p className="text-xs text-slate-500">Suspend or remove any owner or PG manager. Removing an owner also removes their properties and managers.</p>
      </div>
      <div className="flex items-start gap-2 bg-violet-50/70 border border-violet-200 rounded-xl p-3 text-xs text-slate-700">
        <Lock className="w-4 h-4 text-violet-700 shrink-0" />
        Tenant & resident profiles are hidden from admins for privacy. Platform total: {residents.length} residents across {properties.length} properties (counts only).
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative"><Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="pl-9 pr-3 py-2 rounded-xl border border-violet-200 bg-white text-xs text-slate-900" /></div>
        {(['all', 'owner', 'manager'] as const).map((r) => (
          <button key={r} onClick={() => setRole(r)} className={`px-3 py-2 rounded-xl text-xs font-bold capitalize ${role === r ? 'bg-violet-600 text-white' : 'bg-violet-50 text-slate-700'}`}>{r === 'all' ? 'All roles' : r + 's'}</button>))}
      </div>
      <div className="bg-white border border-violet-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500 uppercase text-[10px]"><tr>{['Name', 'Role', 'Email', 'Property access', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {staff.map((a) => {
              const props = a.role === 'owner' ? properties.filter((p) => p.ownerId === a.id) : properties.filter((p) => a.propertyIds?.includes(p.id));
              return (
                <tr key={a.id} className="border-t border-violet-200">
                  <td className="px-4 py-3 font-bold text-slate-900">{a.name}</td>
                  <td className="px-4 capitalize">{a.role === 'manager' ? 'PG manager' : 'PG owner'}</td>
                  <td className="px-4 text-slate-500">{a.email}</td>
                  <td className="px-4 text-slate-700">{props.length ? props.map((p) => p.name).slice(0, 2).join(', ') + (props.length > 2 ? ` +${props.length - 2}` : '') : 'None'}</td>
                  <td className="px-4"><StatusBadge value={a.status} /></td>
                  <td className="px-4 space-x-1 whitespace-nowrap">
                    <button className="btn-mini bg-amber-600" onClick={() => toggleSuspend(a.id)}>{a.status === 'active' ? 'Suspend' : 'Reactivate'}</button>
                    <button className="btn-mini bg-rose-600" onClick={() => setConfirm(a.id)}>Remove</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {target && (
        <div className="fixed inset-0 z-50 bg-indigo-950/70 flex items-center justify-center p-4">
          <div className="bg-white border border-violet-200 rounded-2xl p-6 max-w-sm space-y-4">
            <ShieldAlert className="w-8 h-8 text-rose-600" />
            <h3 className="font-black text-slate-900 text-lg">Remove {target.name}?</h3>
            <p className="text-xs text-slate-500">
              {target.role === 'owner' ? 'All their properties, rooms, residents, complaints and managers will be deleted. ' : 'Their access to the property will be removed. '}This cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <button className="px-4 py-2 rounded-xl bg-violet-50 text-slate-900 text-xs font-bold" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold" onClick={() => { removeAccount(target.id); setConfirm(null); }}>Yes, remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
