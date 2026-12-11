'use client';

import React, { useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';

export default function OwnerManagers() {
  const { accounts, properties, complaints, currentAccount, addManager, assignManagerProperty, removeAccount } = useApp();
  const myProps = properties.filter((p) => p.ownerId === currentAccount?.id);
  const mgrs = accounts.filter((a) => a.role === 'manager' && a.ownerId === currentAccount?.id);
  const [form, setForm] = useState({ name: '', email: '', phone: '', propertyId: myProps[0]?.id || '' });
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <div className="space-y-6 pb-16 text-slate-900">
      <div><h1 className="text-2xl font-black text-white">PG managers</h1>
        <p className="text-sm text-slate-400">Add managers, assign each to one property, change the assignment or remove their access.</p></div>

      <div className="bg-white rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]"><tr>{['Manager', 'Contact', 'Assigned property', 'Open complaints', 'Status', 'Actions'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {mgrs.map((m) => {
              const pid = m.propertyIds?.[0] || '';
              const open = complaints.filter((c) => c.propertyId === pid && ['open', 'escalated'].includes(c.status)).length;
              return (
                <tr key={m.id} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-bold">{m.name}<span className="block font-normal text-slate-400">{m.email}</span></td>
                  <td className="px-3">{m.phone}</td>
                  <td className="px-3">
                    <select value={pid} onChange={(e) => assignManagerProperty(m.id, e.target.value)} className="border border-slate-300 rounded-lg px-2 py-1">
                      <option value="">Unassigned</option>
                      {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </td>
                  <td className="px-3 font-bold">{open}</td>
                  <td className="px-3"><StatusBadge value={m.status} /></td>
                  <td className="px-3">
                    {confirmId === m.id ? (
                      <span className="space-x-1"><button className="btn-mini bg-rose-600" onClick={() => { removeAccount(m.id); setConfirmId(null); }}>Confirm remove</button><button className="btn-mini bg-slate-500" onClick={() => setConfirmId(null)}>Cancel</button></span>
                    ) : (<button className="btn-mini bg-rose-600" onClick={() => setConfirmId(m.id)}><Trash2 className="w-3 h-3" /> Remove</button>)}
                  </td>
                </tr>
              );
            })}
            {mgrs.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">No managers yet. Add one below.</td></tr>}
          </tbody>
        </table>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (form.propertyId && addManager(currentAccount!.id, form)) setForm({ ...form, name: '', email: '', phone: '' }); }}
        className="bg-slate-800 rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-white text-xs">
        {(['name', 'email', 'phone'] as const).map((k) => (
          <input key={k} required value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} placeholder={k === 'name' ? 'Manager name' : k === 'email' ? 'Login email' : 'Phone'} type={k === 'email' ? 'email' : 'text'}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2" />))}
        <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
          {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="sm:col-span-2 lg:col-span-5 inline-flex items-center justify-center gap-2 bg-teal-500 text-slate-950 font-bold rounded-xl py-2.5"><UserPlus className="w-4 h-4" /> Add manager (password: 123)</button>
      </form>
    </div>
  );
}
