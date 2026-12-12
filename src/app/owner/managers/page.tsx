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
      <div><h1 className="text-2xl font-black text-slate-900">PG managers</h1>
        <p className="text-sm text-slate-500">Add managers and assign them to one or more owned properties.</p></div>

      <div className="bg-white rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-violet-50 text-slate-600 uppercase text-[10px]"><tr>{['Manager', 'Contact', 'Assigned properties', 'Open complaints', 'Status', 'Actions'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {mgrs.map((m) => {
              const assigned = m.propertyIds || [];
              const open = complaints.filter((c) => assigned.includes(c.propertyId) && ['open', 'escalated'].includes(c.status)).length;
              return (
                <tr key={m.id} className="border-t border-violet-100">
                  <td className="px-3 py-3 font-bold">{m.name}<span className="block font-normal text-slate-500">{m.email}</span></td>
                  <td className="px-3">{m.phone}</td>
                  <td className="px-3">
                    <div className="min-w-40 space-y-1">{myProps.map((p) => <label key={p.id} className="flex items-center gap-2 whitespace-nowrap"><input type="checkbox" checked={assigned.includes(p.id)} onChange={() => assignManagerProperty(m.id, p.id)} />{p.name}</label>)}<span className="block text-[10px] text-slate-500">{assigned.length} assigned</span></div>
                  </td>
                  <td className="px-3 font-bold">{open}</td>
                  <td className="px-3"><StatusBadge value={m.status} /></td>
                  <td className="px-3">
                    {confirmId === m.id ? (
                      <span className="space-x-1"><button className="btn-mini bg-rose-600" onClick={() => { removeAccount(m.id); setConfirmId(null); }}>Confirm remove</button><button className="btn-mini bg-violet-200" onClick={() => setConfirmId(null)}>Cancel</button></span>
                    ) : (<button className="btn-mini bg-rose-600" onClick={() => setConfirmId(m.id)}><Trash2 className="w-3 h-3" /> Remove</button>)}
                  </td>
                </tr>
              );
            })}
            {mgrs.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-600">No managers yet. Add one below.</td></tr>}
          </tbody>
        </table>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (form.propertyId && addManager(currentAccount!.id, form)) setForm({ ...form, name: '', email: '', phone: '' }); }}
        className="bg-white border border-violet-200 shadow-md shadow-violet-200/50 rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-slate-900 text-xs">
        {(['name', 'email', 'phone'] as const).map((k) => (
          <input key={k} required value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} placeholder={k === 'name' ? 'Manager name' : k === 'email' ? 'Login email' : 'Phone'} type={k === 'email' ? 'email' : 'text'}
            className="bg-white border border-violet-200 rounded-lg px-3 py-2" />))}
        <select required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="bg-white border border-violet-200 rounded-lg px-3 py-2">
          {myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="sm:col-span-2 lg:col-span-5 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-sky-600 to-violet-600 hover:from-sky-700 hover:to-violet-700 text-white font-bold rounded-xl py-2.5"><UserPlus className="w-4 h-4" /> Add manager</button>
      </form>
    </div>
  );
}
