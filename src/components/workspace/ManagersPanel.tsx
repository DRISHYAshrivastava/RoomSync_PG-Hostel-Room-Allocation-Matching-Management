'use client';

import React, { useState } from 'react';
import { Check, Pencil, UserPlus, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import StatusBadge from '@/components/ops/StatusBadge';
import { fmtDate } from '@/lib/workspace';
import type { PublicAccount } from '@/types';
import CallButton from '@/components/common/CallButton';
import { Avatar, Empty, Field, Modal, btnGhost, btnPrimary, card, inputCls } from './ui';

function EditManager({ m, onClose }: { m: PublicAccount; onClose: () => void }) {
  const { updateManager } = useApp();
  const [f, setF] = useState({ name: m.name, email: m.email, phone: m.phone }); const [err, setErr] = useState('');
  return (
    <Modal title={`Edit ${m.name}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const r = updateManager(m.id, f); if (r.ok) onClose(); else setErr(r.error); }}>
        {(['name', 'email', 'phone'] as const).map((k) => <Field key={k} label={k === 'name' ? 'Name' : k === 'email' ? 'Login email' : 'Phone'}><input className={inputCls} type={k === 'email' ? 'email' : 'text'} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErr(''); }} required /></Field>)}
        <p className="text-[11px] text-slate-600">Editing details never changes which properties this manager can open.</p>
        {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={btnGhost} onClick={onClose}>Cancel</button><button className={btnPrimary}>Save</button></div>
      </form>
    </Modal>
  );
}

/** Owner: pending requests, managers, assignment per property, deactivate, remove. With propertyId, shows that property's managers. */
export default function ManagersPanel({ propertyId }: { propertyId?: string }) {
  const { accounts, properties, complaints, currentAccount, addManager, assignManagerProperty, toggleSuspend, removeAccount, managerRegistrations, decideManagerRegistration } = useApp();
  const myProps = properties.filter((p) => p.ownerId === currentAccount?.id);
  const all = accounts.filter((a) => a.role === 'manager' && a.ownerId === currentAccount?.id);
  const mgrs = propertyId ? all.filter((m) => (m.propertyIds ?? []).includes(propertyId)) : all;
  const pending = managerRegistrations.filter((r) => r.status === 'pending' && r.ownerId === currentAccount?.id);
  const [editing, setEditing] = useState<PublicAccount | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [created, setCreated] = useState<{ name: string; email: string; password: string } | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', propertyId: propertyId ?? myProps[0]?.id ?? '' });

  return (
    <div className="space-y-5">
      {pending.length > 0 && !propertyId && (
        <section className="space-y-2" aria-label="Pending manager requests"><h2 className="text-lg font-black">Pending requests ({pending.length})</h2>
          <p className="text-xs text-slate-600">These people have no access and see no property until you approve them. Choose the properties they may manage.</p>
          {pending.map((q) => { const sel = picks[q.id] ?? q.requestedPropertyIds; return (
            <article key={q.id} className={`${card} space-y-2`}>
              <p className="flex flex-wrap items-center justify-between gap-2"><b>{q.name}</b><span className="text-xs text-slate-600">{q.email} · {q.phone} · {fmtDate(q.createdAt)}</span></p>
              <fieldset><legend className="text-[11px] font-bold uppercase text-slate-600">Assign properties</legend>
                <div className="mt-1 flex flex-wrap gap-3">{myProps.map((p) => <label key={p.id} className="flex items-center gap-1.5 text-xs text-slate-800"><input type="checkbox" checked={sel.includes(p.id)} onChange={() => setPicks({ ...picks, [q.id]: sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id] })} />{p.name}{q.requestedPropertyIds.includes(p.id) ? ' (requested)' : ''}</label>)}</div></fieldset>
              <div className="flex gap-2"><button className={btnPrimary} onClick={() => decideManagerRegistration(q.id, 'approved', { propertyIds: sel })}><Check className="h-3.5 w-3.5" />Approve</button><button className={btnGhost} onClick={() => decideManagerRegistration(q.id, 'rejected')}><X className="h-3.5 w-3.5" />Reject</button></div>
            </article>); })}
        </section>
      )}

      <section className="space-y-2"><h2 className="text-lg font-black">{propertyId ? 'Managers of this property' : 'PG managers'}</h2>
        {mgrs.length === 0 ? <Empty>No managers {propertyId ? 'assigned to this property' : 'yet'}.</Empty> : mgrs.map((m) => {
          const assigned = m.propertyIds ?? [];
          const open = complaints.filter((c) => assigned.includes(c.propertyId) && ['open', 'escalated'].includes(c.status)).length;
          const history = (m.assignmentHistory ?? []).slice(-4).reverse();
          return (
            <article key={m.id} className={`${card} space-y-3`}>
              <div className="flex flex-wrap items-center gap-3"><Avatar name={m.name} avatarRef={m.avatarRef} size="h-10 w-10 text-xs" />
                <div className="min-w-0 flex-1"><p className="font-extrabold">{m.name} <StatusBadge value={m.status} /></p><p className="break-all text-xs text-slate-600">{m.email} · {m.phone}</p></div>
                <div className="flex flex-wrap gap-1.5">
                  <button className={btnGhost} onClick={() => setEditing(m)}><Pencil className="h-3.5 w-3.5" />Edit</button>
                  <CallButton label="Call Manager" phone={m.phone} name={m.name} compact />
                  <button className={btnGhost} onClick={() => toggleSuspend(m.id)}>{m.status === 'suspended' ? 'Reactivate' : 'Deactivate'}</button>
                  {confirmId === m.id ? <><button className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white" onClick={() => { removeAccount(m.id); setConfirmId(null); }}>Confirm remove</button><button className={btnGhost} onClick={() => setConfirmId(null)}>Cancel</button></> : <button className="rounded-xl border border-rose-300 px-3 py-2 text-xs font-bold text-rose-700" onClick={() => setConfirmId(m.id)}>Remove</button>}
                </div></div>
              <fieldset><legend className="text-[11px] font-bold uppercase text-slate-600">Assigned properties ({assigned.length}) · {open} open complaint{open === 1 ? '' : 's'}</legend>
                <div className="mt-1 flex flex-wrap gap-3">{myProps.map((p) => <label key={p.id} className="flex items-center gap-1.5 text-xs text-slate-800"><input type="checkbox" checked={assigned.includes(p.id)} onChange={() => assignManagerProperty(m.id, p.id)} />{p.name}</label>)}</div>
                <p className="mt-1 text-[11px] text-slate-600">Removing a property stops access only. Past complaints, payments and messages stay on record.</p></fieldset>
              {history.length > 0 && <p className="text-[11px] text-slate-600">Recent changes: {history.map((h) => `${h.action} ${properties.find((p) => p.id === h.propertyId)?.name ?? h.propertyId} (${fmtDate(h.at)})`).join('; ')}</p>}
            </article>);
        })}
      </section>

      {!propertyId && (
        <form onSubmit={(e) => { e.preventDefault(); if (form.propertyId && addManager(currentAccount!.id, form).ok) { setCreated({ name: form.name, email: form.email.trim().toLowerCase(), password: form.password }); setForm({ ...form, name: '', email: '', phone: '', password: '' }); } }} className={`${card} grid items-end gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4`}>
          <p className="font-extrabold text-sm sm:col-span-2 lg:col-span-4">Add a manager directly</p>
          {(['name', 'email', 'phone', 'password'] as const).map((k) => <input key={k} required className={inputCls} value={form[k]} onChange={(e) => { setCreated(null); setForm({ ...form, [k]: e.target.value }); }} placeholder={k === 'name' ? 'Manager name' : k === 'email' ? 'Login email (user ID)' : k === 'phone' ? 'Phone' : 'Set a password (min 6)'} type={k === 'email' ? 'email' : 'text'} minLength={k === 'password' ? 6 : undefined} autoComplete={k === 'password' ? 'off' : undefined} aria-label={k} />)}
          <select className={inputCls} aria-label="Property" value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>{myProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button className={`${btnPrimary} sm:col-span-2 lg:col-span-4`}><UserPlus className="h-4 w-4" />Add manager</button>
          {created && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 sm:col-span-2 lg:col-span-4">Manager created. Share these login details with <b>{created.name}</b>: user ID <b>{created.email}</b>, password <b>{created.password}</b>. They choose <b>Manager</b> on the login page.</p>}
        </form>
      )}
      {editing && <EditManager m={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
