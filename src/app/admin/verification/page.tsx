'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import AdminChat from '@/components/trust/AdminChat';
import { getFile } from '@/lib/fileStore';
import { saveTrust, uid, useTrust } from '@/lib/trust';

export default function AdminVerification() {
  const { accounts } = useApp();
  const { proofs, requests, chat } = useTrust();
  const [open, setOpen] = useState('');
  const people = accounts.filter((a) => (a.role === 'owner' || a.role === 'manager') && a.status !== 'archived');
  const view = async (ref: string) => {
    const tab = window.open('', '_blank');
    const blob = await getFile(ref);
    if (tab && blob) tab.location.href = URL.createObjectURL(blob);
    else { tab?.close(); window.alert('This file could not be opened.'); }
  };
  const decide = (id: string, status: 'approved' | 'rejected') => saveTrust((t) => ({ proofs: t.proofs.map((p) => (p.id === id ? { ...p, status } : p)) }));
  const ask = (ownerId: string) => {
    const text = window.prompt('Which document do you need?')?.trim();
    if (text) saveTrust((t) => ({ requests: [...t.requests, { id: uid(), ownerId, text, done: false }] }));
  };
  const btn = 'rounded-lg border border-violet-300 px-2 py-1 text-xs font-bold';
  return (
    <div className="space-y-3 pb-16">
      <h1 className="text-2xl font-black">Verification and chat</h1>
      {people.map((a) => (
        <section key={a.id} className="space-y-2 rounded-2xl border border-violet-200 bg-white p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-extrabold">{a.name} <span className="text-xs font-medium text-slate-500">{a.role}, {a.phone}</span></p>
            <div className="flex gap-2">
              {a.role === 'owner' && <button className={btn} onClick={() => ask(a.id)}>Request document</button>}
              <button className={btn} onClick={() => setOpen(open === a.id ? '' : a.id)}>Chat ({chat.filter((m) => m.userId === a.id).length})</button>
            </div>
          </div>
          {proofs.filter((p) => p.ownerId === a.id).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 text-xs">
              <span>{p.name}: <b>{p.status}</b></span>
              <button className={btn} onClick={() => view(p.ref)}>View</button>
              <button className={btn} onClick={() => decide(p.id, 'approved')}>Approve</button>
              <button className={btn} onClick={() => decide(p.id, 'rejected')}>Reject</button>
            </div>
          ))}
          {requests.filter((r) => r.ownerId === a.id && !r.done).map((r) => <p key={r.id} className="text-xs text-amber-800">Waiting for: {r.text}</p>)}
          {open === a.id && <AdminChat userId={a.id} asAdmin />}
        </section>
      ))}
    </div>
  );
}
